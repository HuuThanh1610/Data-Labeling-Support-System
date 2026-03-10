package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to delete one or more data items from a dataset")
public class DeleteDataItemsRequest {
    
    @NotEmpty(message = "Data item IDs list cannot be empty")
    @Schema(description = "List of data item IDs to delete", example = "[1, 2, 3]")
    private List<Long> dataItemIds;
}
