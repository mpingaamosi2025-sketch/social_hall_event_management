package tz.co.shems.report;

import java.math.BigDecimal;
import java.util.Map;

public final class ReportDtos {
    private ReportDtos() {
    }

    public record SummaryResponse(
        long reservationCount,
        long customerCount,
        long hallCount,
        long activeHallCount,
        long paymentCount,
        BigDecimal paymentTotal,
        String currency,
        Map<String, Long> reservationsByStatus
    ) {
    }
}
