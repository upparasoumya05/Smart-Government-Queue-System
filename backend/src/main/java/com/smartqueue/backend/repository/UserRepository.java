package com.smartqueue.backend.repository;

import com.smartqueue.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findFirstByMobile(String mobile);

    Optional<User> findByStaffId(Long staffId);

    long countByRoleIgnoreCase(String role);

    @Query("SELECT u FROM User u WHERE LOWER(u.role) = 'citizen' AND (" +
           "LOWER(u.fullName) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "u.mobile LIKE CONCAT('%', :query, '%')) " +
           "ORDER BY u.fullName ASC")
    List<User> searchCitizens(@Param("query") String query);
}
