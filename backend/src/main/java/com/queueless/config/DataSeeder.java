package com.queueless.config;

import com.queueless.entity.*;
import com.queueless.repository.EquipmentRepository;
import com.queueless.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seed(UserRepository users, EquipmentRepository equipment, PasswordEncoder encoder) {
        return args -> {
            if (users.count() == 0) {
                users.save(new User("Admin", "admin@queueless.com", encoder.encode("admin123"), Role.ADMIN));
                users.save(new User("Test Student", "student@queueless.com", encoder.encode("student123"), Role.STUDENT));
            }
            if (equipment.count() == 0) {
                equipment.save(new Equipment("Oscilloscope #1", "Electronics", 1, EquipmentStatus.AVAILABLE));
                equipment.save(new Equipment("Arduino Kit #1", "Electronics", 1, EquipmentStatus.AVAILABLE));
                equipment.save(new Equipment("Projector #1", "AV", 1, EquipmentStatus.AVAILABLE));
                equipment.save(new Equipment("Laptop #1", "Computing", 1, EquipmentStatus.MAINTENANCE));
            }
        };
    }
}
