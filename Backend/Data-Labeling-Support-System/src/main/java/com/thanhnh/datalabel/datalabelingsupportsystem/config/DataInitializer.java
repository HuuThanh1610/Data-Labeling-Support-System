package com.thanhnh.datalabel.datalabelingsupportsystem.config;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.Role;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.UserStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.RoleRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Arrays;
import java.util.List;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DataInitializer {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Bean
    CommandLineRunner initDatabase() {
        return args -> {
            // Initialize default roles
            List<String> defaultRoles = Arrays.asList("ADMIN", "MANAGER", "REVIEWER", "ANNOTATOR");
            
            for (String roleName : defaultRoles) {
                if (roleRepository.findByName(roleName).isEmpty()) {
                    Role role = new Role(roleName);
                    roleRepository.save(role);
                    log.info("Created role: {}", roleName);
                } else {
                    log.info("Role already exists: {}", roleName);
                }
            }
            
            // Create default users for each role
            createDefaultUser("admin", "admin@datalabel.com", "Admin@123", 
                "System Administrator", "ADMIN");
            
            createDefaultUser("manager", "manager@datalabel.com", "Manager@123", 
                "Project Manager", "MANAGER");
            
            createDefaultUser("reviewer", "reviewer@datalabel.com", "Reviewer@123", 
                "Data Reviewer", "REVIEWER");
            
            createDefaultUser("annotator", "annotator@datalabel.com", "Annotator@123", 
                "Data Annotator", "ANNOTATOR");
        };
    }
    
    private void createDefaultUser(String username, String email, String password, 
                                   String fullName, String roleName) {
        if (userRepository.findByUsername(username).isEmpty()) {
            Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new RuntimeException(roleName + " role not found"));
            
            User user = new User();
            user.setUsername(username);
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(password));
            user.setFullName(fullName);
            user.setStatus(UserStatus.ACTIVE);
            user.setRole(role);
            
            userRepository.save(user);
            log.info("Created default {} user (username: {}, password: {})", 
                roleName, username, password);
        } else {
            log.info("{} user already exists", username);
        }
    }
}
