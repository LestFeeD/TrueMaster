package com.okli.user_service.repository;

import com.okli.user_service.dto.response.MonthlyStat;
import com.okli.user_service.entity.UserVisit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface UserVisitRepository extends JpaRepository<UserVisit, Long> {

    @Query("SELECT new com.okli.user_service.dto.response.MonthlyStat(EXTRACT(MONTH FROM v.visitTime), COUNT(v)) " +
            "FROM UserVisit v " +
            "WHERE v.visitTime >= :start AND v.visitTime < :end " +
            "GROUP BY EXTRACT(MONTH FROM v.visitTime) " +
            "ORDER BY 1 ASC")
    List<MonthlyStat> countVisitsByMonthBetween(@Param("start") LocalDateTime start,
                                                @Param("end") LocalDateTime end);
}
