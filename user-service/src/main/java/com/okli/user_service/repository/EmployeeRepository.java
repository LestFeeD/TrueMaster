package com.okli.user_service.repository;

import com.okli.user_service.dto.EmployeeClientDto;
import com.okli.user_service.entity.Employee;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long>, JpaSpecificationExecutor<Employee> {

    @Query(
            value = """
            SELECT e.*
            FROM employee e
            JOIN employee_order eo ON e.id = eo.id_employee
            WHERE eo.id_order = :orderId
            """,
            nativeQuery = true
    )
    List<Employee> findEmployeesByOrder(@Param("orderId") Long orderId);

    @Query(
            value = """
        SELECT p.id AS id,
               p.name AS name,
               p.surname AS surname
        FROM employee p
        WHERE p.id IN :ids
    """,
            nativeQuery = true
    )
    List<EmployeeClientDto> findEmployeeDtoByEmployeeIds(@Param("ids") List<Long> employeeIds);

    @Query(
            value = """
          SELECT e.*
            FROM employee e
            JOIN work eo ON e.id = eo.master_id
            WHERE eo.id = :workId
            """,
            nativeQuery = true
    )
    Employee findEmployeeByWorker(@Param("workId") Long workId);

   /* @Query(
            value = """
          SELECT  e.id as id,
                    e.name AS name,
                   e.surname AS surname
            FROM employee e
            JOIN employee_work eo ON e.id = eo.id_employee
            WHERE eo.id_work = :workId
            """,
            nativeQuery = true
    )
    EmployeeClientDto findEmployeeByWorker(@Param("workId") Long workId);*/

    @Modifying
    @Query(value = """
       DELETE FROM employee_order
       WHERE id_order = :orderId
         AND id_employee = :employeeId
       """,
            nativeQuery = true)
    void deleteByOrderAndEmployee(@Param("orderId") Long orderId,
                                        @Param("employeeId") Long employeeId);

    @Modifying
    @Transactional
    @Query(value = """
       DELETE FROM task_employees
       WHERE id_task = :taskId
         AND id_employee = :employeeId
       """,
            nativeQuery = true)
    void deleteByTaskAndEmployee(@Param("taskId") Long taskId,
                                  @Param("employeeId") Long employeeId);

    @Modifying
    @Transactional
    @Query(value = """
           INSERT INTO employee_order (id_employee, id_order)
           VALUES (:employeeId, :orderId)
           """, nativeQuery = true)
    void insertEmployeeOrder(
            @Param("employeeId") Long employeeId,
            @Param("orderId") Long orderId
    );


    @Modifying
    @Transactional
    @Query(value = """
           INSERT INTO task_employees (id_employee, id_task)
           VALUES (:employeeId, :taskId)
           """, nativeQuery = true)
    void insertEmployeeTask(
            @Param("employeeId") Long employeeId,
            @Param("taskId") Long taskId
    );


    @Query("SELECT e FROM Employee e JOIN FETCH e.post WHERE e.email = :email")
    Optional<Employee> findByEmail(@Param("email") String email);

    @Query("SELECT COUNT(e) FROM Employee e WHERE DATE(e.createdAt) = :date")
    long countByRegistrationDate(@Param("date") LocalDate date);
}
