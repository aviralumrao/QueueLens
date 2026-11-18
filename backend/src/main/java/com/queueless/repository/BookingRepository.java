package com.queueless.repository;

import com.queueless.entity.Booking;
import com.queueless.entity.BookingStatus;
import com.queueless.dto.EquipmentCount;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    // Overlap rule: existingStart < requestedEnd AND existingEnd > requestedStart
    // Strict < and > mean back-to-back bookings (12:00 end, 12:00 start) are allowed.
    // Returns active reservations that intersect the requested half-open interval.
    @Query("""
            select b from Booking b
            where b.equipment.id = :equipmentId
              and b.status in :statuses
              and b.startTime < :requestedEnd
              and b.endTime > :requestedStart
            """)
    List<Booking> findOverlapping(@Param("equipmentId") UUID equipmentId,
                                  @Param("statuses") Collection<BookingStatus> statuses,
                                  @Param("requestedStart") LocalDateTime requestedStart,
                                  @Param("requestedEnd") LocalDateTime requestedEnd);

    List<Booking> findByUserEmailOrderByStartTimeDesc(String email);

    List<Booking> findByEquipmentIdAndStatusInAndEndTimeAfterOrderByStartTime(
            UUID equipmentId, Collection<BookingStatus> statuses, LocalDateTime after);

    List<Booking> findAllByOrderByCreatedAtDesc();

    long countByStatus(BookingStatus status);

    @Query("""
            select b from Booking b join fetch b.equipment join fetch b.user
            where b.status in :statuses
              and b.startTime < :windowEnd
              and b.endTime > :windowStart
            order by b.startTime
            """)
    List<Booking> findActiveInWindow(@Param("statuses") Collection<BookingStatus> statuses,
                                     @Param("windowStart") LocalDateTime windowStart,
                                     @Param("windowEnd") LocalDateTime windowEnd);

    @Query("""
            select new com.queueless.dto.EquipmentCount(b.equipment.name, count(b))
            from Booking b group by b.equipment.name order by count(b) desc
            """)
    List<EquipmentCount> topEquipment(Pageable pageable);
}
