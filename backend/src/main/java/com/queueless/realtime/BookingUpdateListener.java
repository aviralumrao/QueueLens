package com.queueless.realtime;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class BookingUpdateListener {

    private final SimpMessagingTemplate messagingTemplate;

    public BookingUpdateListener(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(BookingUpdateEvent event) {
        messagingTemplate.convertAndSend("/topic/admin/bookings", event.bookingChange());
        messagingTemplate.convertAndSendToUser(
                event.userEmail(), "/queue/bookings", event.bookingChange());
        messagingTemplate.convertAndSend("/topic/schedule", event.scheduleChange());
    }
}
