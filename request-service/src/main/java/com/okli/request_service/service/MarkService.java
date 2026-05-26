package com.okli.request_service.service;

import com.okli.request_service.entity.Mark;
import com.okli.request_service.entity.MarkOrder;
import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.entity.compound_key.IdMarkOrder;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.repository.MarkOrderRepository;
import com.okli.request_service.repository.MarkRepository;
import com.okli.request_service.repository.OrderCounterpartyRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
public class MarkService {
    private final MarkRepository markRepository;
    private final MarkOrderRepository markOrderRepository;
    private final OrderCounterpartyRepository orderCounterpartyRepository;

    public MarkService(MarkRepository markRepository, MarkOrderRepository markOrderRepository, OrderCounterpartyRepository orderCounterpartyRepository) {
        this.markRepository = markRepository;
        this.markOrderRepository = markOrderRepository;
        this.orderCounterpartyRepository = orderCounterpartyRepository;
    }

    public void deleteFromOrder(Long markId, Long orderId) {
        markOrderRepository.deleteByOrderIdAndMarkId(orderId, markId);
    }


    public void addMarkInOrder(Long markId, Long orderId, LocalDate lastDay) {
        Mark mark = markRepository.findById(markId)
                .orElseThrow(() -> new NotFoundException("Mark not found by ID"));
        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId) // здесь было markId, должно быть orderId
                .orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));

        // Создаём объект композитного ключа
        IdMarkOrder id = new IdMarkOrder();
        id.setIdMark(markId);
        id.setIdOrder(orderId);

        MarkOrder mo = new MarkOrder();
        mo.setIdMarkOrder(id);   // Устанавливаем EmbeddedId
        mo.setMark(mark);
        mo.setOrderCounterparty(orderCounterparty);
        mo.setLastDay(lastDay);

        markOrderRepository.save(mo);
    }


}
