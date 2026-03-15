package com.thanhnh.datalabel.datalabelingsupportsystem;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DataLabelingSupportSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(DataLabelingSupportSystemApplication.class, args);
    }

}
