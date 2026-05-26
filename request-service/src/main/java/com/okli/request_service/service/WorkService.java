package com.okli.request_service.service;

import com.okli.request_service.aspect.AuditLog;
import com.okli.request_service.client.UserClient;
import com.okli.request_service.dto.client_dto.EmployeeClientDto;
import com.okli.request_service.dto.create.WorkCreateDto;
import com.okli.request_service.dto.response.OrderInfoResponseDto;
import com.okli.request_service.dto.response.WorkAllResponseDto;
import com.okli.request_service.dto.update.WorkUpdateDto;
import com.okli.request_service.entity.*;
import com.okli.request_service.entity.compound_key.IdEmployeeWork;
import com.okli.request_service.entity.enums.DiscountType;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.mapper.WorkMapper;
import com.okli.request_service.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class WorkService {
    private final DirectionWorkRepository directionWorkRepository;
    private final WorkRepository workRepository;
    private final OrderCounterpartyRepository orderCounterpartyRepository;
    private final WorkTemplateRepository workTemplateRepository;
    private final UserClient userClient;
    public final WorkMapper workMapper;


    public WorkService(DirectionWorkRepository directionWorkRepository, WorkRepository workRepository, OrderCounterpartyRepository orderCounterpartyRepository,  WorkTemplateRepository workTemplateRepository, UserClient userClient, WorkMapper workMapper) {
        this.directionWorkRepository = directionWorkRepository;
        this.workRepository = workRepository;
        this.orderCounterpartyRepository = orderCounterpartyRepository;
        this.workTemplateRepository = workTemplateRepository;
        this.userClient = userClient;
        this.workMapper = workMapper;
    }

  /*  public List<WorkAllResponseDto> getAllWorkByOrder(Long orderId) {
        List<Work> workList = workRepository.findWorksByOrderCounterparty_Id(orderId);

        for (Work work : workList) {
            List<Long> employeeIds = employeeWorkRepository
                    .findEmployeeIdsByWorkId(work.getId());

            List<WorkerResponseDto> employees =
                    employeeIds.stream()
                            .map(userClient::getEmployeeByWork)
                            .toList();
        }
    }*/

    public WorkAllResponseDto getWork(Long workId) {
    Work work = workRepository.findById(workId).orElseThrow(() -> new NotFoundException("Work not found by ID"));

        WorkAllResponseDto dto  =  workMapper.toWorkDto(work);
        EmployeeClientDto workerResponseDto = userClient.getEmployeeByWork(workId);

        return new WorkAllResponseDto(
                dto.id(),
                dto.workTemplatesResponseDto(),
                dto.price(),
                dto.quantity(),
                dto.discount(),
                dto.discountType(),
                workerResponseDto,
                dto.amount()
        );
    }

    @AuditLog(action = "WORK_ADDED", entity = "ORDER")
    public void createWork(Long orderId, WorkCreateDto dto) {
        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId).orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));
        WorkTemplate workTemplate = workTemplateRepository.findById(dto.workTemplateId()).orElseThrow(() -> new NotFoundException("WorkTemplate not found by ID"));


        Work work = Work.builder()
                .workTemplate(workTemplate)
                .price(dto.price())
                .quantity(dto.quantity())
                .discount(dto.discount())
                .comment(dto.comment())
                .orderCounterparty(orderCounterparty)
                .masterId(dto.workerId())
                .build();

        workRepository.save(work);


    }

    @AuditLog(action = "WORK_UPDATED", entity = "ORDER")
    public void updateWork(Long workId, WorkUpdateDto dto) {
        Work work = workRepository.findById(workId)
                .orElseThrow(() -> new NotFoundException("Work not found by ID"));

        // Обновление шаблона работы
        if (dto.workTemplateId() != null) {
            WorkTemplate template = workTemplateRepository.findById(dto.workTemplateId())
                    .orElseThrow(() -> new NotFoundException("Work template not found"));
            work.setWorkTemplate(template);
        }

        // Обновление цены, количества, скидки
        if (dto.price() != null) work.setPrice(dto.price());
        if (dto.quantity() != null) work.setQuantity(dto.quantity());
        if (dto.discount() != null) work.setDiscount(dto.discount());
        if (dto.discountType() != null) {
            work.setDiscountType(DiscountType.valueOf(dto.discountType()));
        }
        if (dto.comment() != null) work.setComment(dto.comment());

        // Обновление мастеров
        if (dto.workerId() != null) {
          work.setMasterId(dto.workerId());
        }

        workRepository.save(work);
    }
    @AuditLog(action = "WORK_REMOVED", entity = "ORDER")
    public void deleteByWorkId(Long workId) {
        Work work = workRepository.findById(workId).orElseThrow(() -> new NotFoundException("Work not found by ID"));
        workRepository.delete(work);
    }

}
