package com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Response after deleting data items")
public class DeleteDataItemsResponse {
    
    @Schema(description = "Dataset ID")
    private Long datasetId;
    
    @Schema(description = "Dataset name")
    private String datasetName;
    
    @Schema(description = "Number of items deleted successfully")
    private int deletedCount;
    
    @Schema(description = "List of deleted data item IDs")
    private List<Long> deletedItemIds;
    
    @Schema(description = "Success message")
    private String message;
}
