package tz.co.shems;

import java.time.LocalDate;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tz.co.shems.customer.CustomerRepository;
import tz.co.shems.hall.HallRepository;
import tz.co.shems.payment.PaymentRepository;
import tz.co.shems.reservation.ReservationRepository;

import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReservationApiIntegrationTest {
    private static final String USERNAME = "test-admin";
    private static final String PASSWORD = "test-secret";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private HallRepository halls;
    @Autowired private CustomerRepository customers;
    @Autowired private ReservationRepository reservations;
    @Autowired private PaymentRepository payments;

    @BeforeEach
    void clearRecords() {
        payments.deleteAll();
        reservations.deleteAll();
        customers.deleteAll();
        halls.deleteAll();
    }

    @Test
    void healthIsPublicButBusinessEndpointsRequireCredentials() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status", is("UP")))
            .andExpect(jsonPath("$.database", is("UP")));

        mockMvc.perform(get("/api/halls"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/halls").with(httpBasic(USERNAME, PASSWORD)))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/halls")
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{invalid json"))
            .andExpect(status().isBadRequest());
    }

    @Test
    void settingsEndpointCanVerifyAdministratorCredentials() throws Exception {
        mockMvc.perform(get("/api/settings"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/settings").with(httpBasic(USERNAME, "incorrect-password")))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/settings").with(httpBasic(USERNAME, PASSWORD)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.organization", is("SHEMS Social Halls")));
    }

    @Test
    void publicRoutesExposeActiveHallContactAndAvailabilityWithoutAdministratorCredentials() throws Exception {
        String activeHallId = createHall("Public Hall", "Active");
        createHall("Private Maintenance Hall", "Maintenance");

        mockMvc.perform(get("/api/public/halls"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()", is(1)))
            .andExpect(jsonPath("$[0].id", is(activeHallId)))
            .andExpect(jsonPath("$[0].name", is("Public Hall")))
            .andExpect(jsonPath("$[0].preparationMinutes").doesNotExist());

        mockMvc.perform(get("/api/public/halls/{id}", activeHallId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name", is("Public Hall")));

        mockMvc.perform(get("/api/public/halls/{id}", "missing-hall"))
            .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/public/settings"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.organization", is("SHEMS Social Halls")))
            .andExpect(jsonPath("$.emailNotifications").doesNotExist());

        mockMvc.perform(get("/api/public/halls/{id}/availability", activeHallId)
                .param("date", LocalDate.now().plusDays(7).toString())
                .param("startTime", "10:00")
                .param("endTime", "12:00"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.available", is(true)))
            .andExpect(jsonPath("$.conflictingReservationId").doesNotExist());
    }

    @Test
    void publicReservationRequestIsSavedAsPendingWithoutReturningCustomerDetails() throws Exception {
        String hallId = createHall("Request Hall", "Active");
        String date = LocalDate.now().plusDays(7).toString();

        String response = mockMvc.perform(post("/api/public/reservations")
                .contentType(MediaType.APPLICATION_JSON)
                .content(reservationJson(hallId, date, "15:00", "17:00", "Public Guest", "+255700000009")))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status", is("Pending")))
            .andExpect(jsonPath("$.eventDate", is(date)))
            .andExpect(jsonPath("$.customerName").doesNotExist())
            .andReturn()
            .getResponse()
            .getContentAsString();

        String reservationCode = objectMapper.readTree(response).get("reservationCode").asText();
        mockMvc.perform(get("/api/reservations").with(httpBasic(USERNAME, PASSWORD))
                .param("status", "Pending"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()", is(1)))
            .andExpect(jsonPath("$[0].id", is(reservationCode)));
    }

    @Test
    void hallImageLargerThanTheLegacyUrlLimitIsPersisted() throws Exception {
        String image = "data:image/webp;base64," + "A".repeat(1200);
        String request = """
            {
              "name":"Image Test Hall",
              "location":"Dar es Salaam",
              "description":"Large image persistence test",
              "capacity":100,
              "standardRentalPrice":500000,
              "preparationMinutes":60,
              "facilities":["Parking"],
              "operationalStatus":"Active",
              "image":"%s"
            }
            """.formatted(image);

        String response = mockMvc.perform(post("/api/halls")
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(request))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
        String hallId = objectMapper.readTree(response).get("id").asText();

        mockMvc.perform(get("/api/halls/{id}", hallId).with(httpBasic(USERNAME, PASSWORD)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.image", is(image)));
    }

    @Test
    void reservationCreationSnapshotsPreparationAndConfirmationPreventsOverlap() throws Exception {
        String hallJson = """
            {
              "name":"Test Hall",
              "location":"Dar es Salaam",
              "description":"Integration test hall",
              "capacity":100,
              "standardRentalPrice":500000,
              "preparationMinutes":90,
              "facilities":["Parking"],
              "operationalStatus":"Active"
            }
            """;
        String hallResponse = mockMvc.perform(post("/api/halls")
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(hallJson))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
        String hallId = objectMapper.readTree(hallResponse).get("id").asText();
        String date = LocalDate.now().plusDays(7).toString();

        String firstCode = createReservation(hallId, date, "First customer", "+255700000001", "10:00", "12:00");
        String secondCode = createReservation(hallId, date, "Second customer", "+255700000002", "13:00", "14:00");

        mockMvc.perform(patch("/api/reservations/{code}/status", firstCode)
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"Confirmed\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.preparationMinutes", is(90)));

        mockMvc.perform(patch("/api/reservations/{code}/status", secondCode)
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"Confirmed\"}"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.message").isString());

        mockMvc.perform(get("/api/reservations")
                .with(httpBasic(USERNAME, PASSWORD))
                .param("status", "Pending"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()", is(1)));
    }

    @Test
    void invalidReservationTimesAndMissingRejectReasonReturnClientErrors() throws Exception {
        String hallJson = """
            {
              "name":"Test Hall",
              "location":"Dar es Salaam",
              "description":"Integration test hall",
              "capacity":100,
              "preparationMinutes":0,
              "operationalStatus":"Active"
            }
            """;
        String hallResponse = mockMvc.perform(post("/api/halls")
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(hallJson))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
        String hallId = objectMapper.readTree(hallResponse).get("id").asText();
        String date = LocalDate.now().plusDays(2).toString();
        String invalidTimes = reservationJson(hallId, date, "10:00", "10:00", "Invalid time", "+255700000003");
        mockMvc.perform(post("/api/reservations")
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(invalidTimes))
            .andExpect(status().isBadRequest());

        String code = createReservation(hallId, date, "Third customer", "+255700000004", "11:00", "12:00");
        mockMvc.perform(patch("/api/reservations/{code}/status", code)
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"Rejected\"}"))
            .andExpect(status().isBadRequest());
    }

    private String createReservation(String hallId, String date, String name, String phone, String start, String end) throws Exception {
        String response = mockMvc.perform(post("/api/reservations")
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(reservationJson(hallId, date, start, end, name, phone)))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
        JsonNode node = objectMapper.readTree(response);
        return node.get("id").asText();
    }

    private String createHall(String name, String status) throws Exception {
        String json = """
            {
              "name":"%s",
              "location":"Dar es Salaam",
              "description":"Public API integration hall",
              "capacity":100,
              "standardRentalPrice":500000,
              "preparationMinutes":60,
              "facilities":["Parking"],
              "operationalStatus":"%s"
            }
            """.formatted(name, status);
        String response = mockMvc.perform(post("/api/halls")
                .with(httpBasic(USERNAME, PASSWORD))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
        return objectMapper.readTree(response).get("id").asText();
    }

    private String reservationJson(String hallId, String date, String start, String end, String name, String phone) {
        return """
            {
              "customerName":"%s",
              "customerPhone":"%s",
              "customerEmail":"",
              "hallId":"%s",
              "eventName":"Test event",
              "eventType":"Meeting",
              "eventDate":"%s",
              "startTime":"%s",
              "endTime":"%s",
              "notes":""
            }
            """.formatted(name, phone, hallId, date, start, end);
    }
}
