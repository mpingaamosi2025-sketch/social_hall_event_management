package tz.co.shems.customer;

import java.util.List;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import tz.co.shems.common.DomainException;
import tz.co.shems.customer.CustomerDtos.CustomerRequest;
import tz.co.shems.customer.CustomerDtos.CustomerResponse;

@Service
public class CustomerService {
    private final CustomerRepository customers;

    public CustomerService(CustomerRepository customers) {
        this.customers = customers;
    }

    @Transactional
    public List<CustomerResponse> list() {
        return customers.findAllByOrderByNameAsc().stream().map(CustomerResponse::from).toList();
    }

    @Transactional
    public CustomerResponse get(Long id) {
        return CustomerResponse.from(require(id));
    }

    @Transactional
    public CustomerResponse create(CustomerRequest request) {
        String phone = normalizePhone(request.phone());
        String email = normalizeEmail(request.email());
        ensureContactAvailable(phone, email, null);
        Customer customer = new Customer(request.name().trim(), phone, email, clean(request.notes()));
        return CustomerResponse.from(customers.save(customer));
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest request) {
        Customer customer = require(id);
        String phone = normalizePhone(request.phone());
        String email = normalizeEmail(request.email());
        ensureContactAvailable(phone, email, id);
        customer.update(request.name().trim(), phone, email, clean(request.notes()));
        return CustomerResponse.from(customers.save(customer));
    }

    @Transactional
    public void delete(Long id) {
        customers.delete(require(id));
    }

    @Transactional
    public Customer upsertFromReservation(String name, String phoneValue, String emailValue) {
        String phone = normalizePhone(phoneValue);
        String email = normalizeEmail(emailValue);
        Customer byPhone = customers.findByPhone(phone).orElse(null);
        Customer byEmail = email == null ? null : customers.findByEmailIgnoreCase(email).orElse(null);
        if (byPhone != null && byEmail != null && !byPhone.getId().equals(byEmail.getId())) {
            throw DomainException.conflict("The supplied phone number and email address belong to different customers.");
        }
        Customer customer = byPhone != null ? byPhone : byEmail;
        if (customer == null) {
            customer = new Customer(name.trim(), phone, email, null);
        } else {
            customer.update(name.trim(), phone, email, customer.getNotes());
        }
        return customers.save(customer);
    }

    private Customer require(Long id) {
        return customers.findById(id).orElseThrow(() -> DomainException.notFound("Customer was not found."));
    }

    private void ensureContactAvailable(String phone, String email, Long excludedId) {
        boolean phoneTaken = excludedId == null
            ? customers.findByPhone(phone).isPresent()
            : customers.existsByPhoneAndIdNot(phone, excludedId);
        boolean emailTaken = email != null && (excludedId == null
            ? customers.findByEmailIgnoreCase(email).isPresent()
            : customers.existsByEmailIgnoreCaseAndIdNot(email, excludedId));
        if (phoneTaken || emailTaken) {
            throw DomainException.conflict("A customer already uses that phone number or email address.");
        }
    }

    private String normalizePhone(String phone) {
        return phone.trim().replaceAll("\\s+", " ");
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) return null;
        return email.trim().toLowerCase(java.util.Locale.ROOT);
    }

    private String clean(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}
