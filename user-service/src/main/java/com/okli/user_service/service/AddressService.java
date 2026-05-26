package com.okli.user_service.service;

import com.okli.user_service.dto.create.AddressCreateDto;
import com.okli.user_service.dto.update.AddressUpdateDto;
import com.okli.user_service.entity.Address;
import com.okli.user_service.entity.City;
import com.okli.user_service.exceptions.BadRequestException;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.AddressRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.BindingResult;

@Service
public class AddressService {
    private final AddressRepository addressRepository;
    private final CityService cityService;


    public AddressService(AddressRepository addressRepository, CityService cityService) {
        this.addressRepository = addressRepository;
        this.cityService = cityService;
    }

    @Transactional
    public Address create(AddressUpdateDto createDto) {

        City city = cityService.findOrCreate(createDto.nameCity());

        return addressRepository.save(
                        Address.builder()
                                .city(city)
                                .street(createDto.street())
                                .home(createDto.home())
                                .build()
                );
    }

    @Transactional
    public void update(AddressUpdateDto updateDto) {
        Address address = addressRepository.findById(updateDto.id()).orElseThrow(() -> new NotFoundException("Address not found by ID"));
        if (updateDto.nameCity() != null) {
            if (updateDto.nameCity().isEmpty()) {
                address.setCity(null);
            } else {
                City city = cityService.findOrCreate(updateDto.nameCity());
                address.setCity(city);
            }
        }

        if(updateDto.street() != null) {
             address.setStreet(updateDto.street());
        }

        if(updateDto.home() != null) {
            address.setHome(updateDto.home());
        }
        addressRepository.save(address);
    }


}
