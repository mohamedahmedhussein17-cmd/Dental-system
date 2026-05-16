import { supabase } from './supabase.js'
// Lucide icons are used via SVG directly for robustness

// UI State
let currentStep = 1;
let selectedService = null;
let selectedDate = null;
let selectedTime = null;

// Initialize Lucide Icons (though we are using SVG directly in some places for speed)
// For Vanilla JS, we'll just use the SVG directly or dynamic injection if needed.

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initScrollHeader();
    initModals();
    initBookingFlow();
    
    // Load dynamic data without blocking
    loadServices().catch(console.error);
});

// Theme Management
function initTheme() {
    const toggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    toggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        
        // Update icon
        toggle.innerHTML = next === 'light' 
            ? `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`
            : `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
    });
}

// Header Scroll Effect
function initScrollHeader() {
    const header = document.getElementById('header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

// Modal Management
function initModals() {
    const modal = document.getElementById('booking-modal');
    const closeBtn = document.querySelector('.close-modal');

    console.log('Initializing modals...');

    // Use event delegation for all booking buttons
    document.addEventListener('click', (e) => {
        const isBookingBtn = e.target.closest('.open-booking') || e.target.id === 'book-btn';
        if (isBookingBtn) {
            console.log('Booking button clicked:', e.target);
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
            resetBooking();
            
            const serviceBtn = e.target.closest('.open-booking');
            if (serviceBtn && serviceBtn.getAttribute('data-service-id')) {
                selectServiceInModal(serviceBtn.getAttribute('data-service-id'));
            }
        }
    });

    closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
}

// Load Services from Supabase
async function loadServices() {
    const container = document.getElementById('services-container');
    const modalContainer = document.getElementById('modal-services');
    
    // Fallback data if Supabase fails
    const fallbackServices = [
        { id: '1', name: 'Dental Checkup', description: 'Complete dental examination and consultation.', duration_minutes: 30, price: 50 },
        { id: '2', name: 'Teeth Cleaning', description: 'Professional cleaning to remove plaque.', duration_minutes: 45, price: 80 },
        { id: '3', name: 'Teeth Whitening', description: 'Cosmetic whitening session for a brighter smile.', duration_minutes: 60, price: 150 }
    ];

    try {
        const { data: services, error } = await supabase
            .from('services')
            .select('*')
            .eq('is_active', true)
            .order('name');

        const displayServices = (services && services.length > 0) ? services : fallbackServices;

        // Render in Home
        container.innerHTML = displayServices.map(service => `
            <div class="service-card reveal">
                <div class="service-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 12c.572 1.142 1.428 2.571 4 2.571 2.571 0 3.428-1.429 4-2.571"/><path d="M7 9h.01"/><path d="M17 9h.01"/><rect width="18" height="18" x="3" y="3" rx="4"/></svg>
                </div>
                <h3>${service.name}</h3>
                <p>${service.description}</p>
                <div class="service-footer">
                    <span class="price">$${service.price}</span>
                    <button class="btn btn-outline btn-sm open-booking" data-service-id="${service.id}">Book Now</button>
                </div>
            </div>
        `).join('');

        // Render in Modal
        modalContainer.innerHTML = displayServices.map(service => `
            <div class="service-option" data-id="${service.id}" data-duration="${service.duration_minutes}">
                <div class="service-option-info">
                    <strong>${service.name}</strong>
                    <span>${service.duration_minutes} mins</span>
                </div>
                <span class="price">$${service.price}</span>
            </div>
        `).join('');

    } catch (err) {
        console.error('Error loading services:', err);
        // Load fallback if error
        renderServices(fallbackServices, container, modalContainer);
    }
}

function renderServices(services, container, modalContainer) {
    container.innerHTML = services.map(service => `
        <div class="service-card reveal">
            <div class="service-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 12c.572 1.142 1.428 2.571 4 2.571 2.571 0 3.428-1.429 4-2.571"/><path d="M7 9h.01"/><path d="M17 9h.01"/><rect width="18" height="18" x="3" y="3" rx="4"/></svg>
            </div>
            <h3>${service.name}</h3>
            <p>${service.description}</p>
            <div class="service-footer">
                <span class="price">$${service.price}</span>
                <button class="btn btn-outline btn-sm open-booking" data-service-id="${service.id}">Book Now</button>
            </div>
        </div>
    `).join('');

    modalContainer.innerHTML = services.map(service => `
        <div class="service-option" data-id="${service.id}" data-duration="${service.duration_minutes}">
            <div class="service-option-info">
                <strong>${service.name}</strong>
                <span>${service.duration_minutes} mins</span>
            </div>
            <span class="price">$${service.price}</span>
        </div>
    `).join('');
}

function selectServiceInModal(id) {
    const options = document.querySelectorAll('.service-option');
    options.forEach(opt => {
        if (opt.getAttribute('data-id') === id) {
            opt.classList.add('selected');
            selectedService = {
                id: id,
                duration: parseInt(opt.getAttribute('data-duration'))
            };
        } else {
            opt.classList.remove('selected');
        }
    });
}

// Booking Flow Logic
function initBookingFlow() {
    const nextBtn = document.getElementById('next-step');
    const prevBtn = document.getElementById('prev-step');
    const submitBtn = document.getElementById('submit-booking');
    const dateInput = document.getElementById('appointment-date');

    // Set min date to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);

    // Service selection
    document.getElementById('modal-services').addEventListener('click', (e) => {
        const option = e.target.closest('.service-option');
        if (option) {
            selectServiceInModal(option.getAttribute('data-id'));
        }
    });

    // Date selection -> Load time slots
    dateInput.addEventListener('change', async (e) => {
        selectedDate = e.target.value;
        await loadAvailableTimeSlots();
    });

    // Next/Prev Buttons
    nextBtn.addEventListener('click', () => {
        if (validateStep(currentStep)) {
            goToStep(currentStep + 1);
        }
    });

    prevBtn.addEventListener('click', () => {
        goToStep(currentStep - 1);
    });

    // Final Submission
    document.getElementById('booking-form').addEventListener('submit', handleBookingSubmit);
}

function validateStep(step) {
    if (step === 1) {
        if (!selectedService) {
            alert('Please select a service.');
            return false;
        }
    } else if (step === 2) {
        if (!selectedDate || !selectedTime) {
            alert('Please select a date and time slot.');
            return false;
        }
    }
    return true;
}

function goToStep(step) {
    const steps = document.querySelectorAll('.form-step');
    const nextBtn = document.getElementById('next-step');
    const prevBtn = document.getElementById('prev-step');
    const submitBtn = document.getElementById('submit-booking');

    steps.forEach(s => s.classList.remove('active'));
    document.querySelector(`.form-step[data-step="${step}"]`).classList.add('active');

    currentStep = step;

    prevBtn.style.display = step > 1 ? 'block' : 'none';
    nextBtn.style.display = step < 3 ? 'block' : 'none';
    submitBtn.style.display = step === 3 ? 'block' : 'none';
}

async function loadAvailableTimeSlots() {
    const container = document.getElementById('time-slots-container');
    container.innerHTML = '<div class="loader"></div>';
    
    try {
        // 1. Get Business Hours for the weekday
        const dayOfWeek = new Date(selectedDate).getDay();
        const { data: bizHours } = await supabase
            .from('business_hours')
            .select('*')
            .eq('weekday', dayOfWeek)
            .single();

        if (!bizHours || !bizHours.is_open) {
            container.innerHTML = '<p>Clinic is closed on this day.</p>';
            return;
        }

        // 2. Get Blocked Dates
        const { data: blocked } = await supabase
            .from('blocked_dates')
            .select('*')
            .eq('blocked_date', selectedDate);

        if (blocked && blocked.length > 0) {
            container.innerHTML = `<p>Clinic is closed: ${blocked[0].reason || 'Holiday'}</p>`;
            return;
        }

        // 3. Get Existing Appointments
        const { data: appointments } = await supabase
            .from('appointments')
            .select('start_time, end_time')
            .eq('appointment_date', selectedDate)
            .neq('status', 'cancelled');

        // 4. Generate Slots
        const slots = generateSlots(bizHours.start_time, bizHours.end_time, 30, appointments);
        
        if (slots.length === 0) {
            container.innerHTML = '<p>No available slots for this day.</p>';
        } else {
            container.innerHTML = slots.map(slot => `
                <div class="time-slot ${slot.available ? '' : 'disabled'}" data-time="${slot.time}">
                    ${slot.time}
                </div>
            `).join('');

            // Add listeners
            document.querySelectorAll('.time-slot:not(.disabled)').forEach(slot => {
                slot.addEventListener('click', () => {
                    document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
                    slot.classList.add('selected');
                    selectedTime = slot.getAttribute('data-time');
                });
            });
        }

    } catch (err) {
        console.error('Error loading slots:', err);
        container.innerHTML = '<p>Error loading availability.</p>';
    }
}

function generateSlots(start, end, interval, booked) {
    const slots = [];
    let current = new Date(`2000-01-01T${start}`);
    const stop = new Date(`2000-01-01T${end}`);

    while (current < stop) {
        const timeStr = current.toTimeString().substring(0, 5);
        const isBooked = booked.some(b => b.start_time.substring(0, 5) === timeStr);
        
        slots.push({
            time: timeStr,
            available: !isBooked
        });
        
        current.setMinutes(current.getMinutes() + interval);
    }
    return slots;
}

async function handleBookingSubmit(e) {
    e.preventDefault();
    const submitBtn = document.getElementById('submit-booking');
    submitBtn.disabled = true;
    submitBtn.innerText = 'Confirming...';

    const formData = {
        full_name: document.getElementById('full_name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        notes: document.getElementById('notes').value,
        service_id: selectedService.id,
        appointment_date: selectedDate,
        start_time: selectedTime,
        end_time: calculateEndTime(selectedTime, selectedService.duration)
    };

    try {
        const { error } = await supabase
            .from('appointments')
            .insert([formData]);

        if (error) throw error;

        // Success state
        document.getElementById('booking-form').innerHTML = `
            <div class="success-message" style="text-align: center; padding: 40px;">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0d9488" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle-2"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
                <h3 style="margin-top: 20px;">Appointment Requested!</h3>
                <p style="color: var(--text-muted); margin-top: 10px;">Thank you, ${formData.full_name}. We've received your request for ${selectedDate} at ${selectedTime}. We'll contact you shortly to confirm.</p>
                <button type="button" class="btn btn-primary" style="margin-top: 30px;" onclick="location.reload()">Close</button>
            </div>
        `;
        document.querySelector('.modal-footer').style.display = 'none';

    } catch (err) {
        alert('Booking failed: ' + err.message);
        submitBtn.disabled = false;
        submitBtn.innerText = 'Confirm Booking';
    }
}

function calculateEndTime(startTime, duration) {
    const [h, m] = startTime.split(':').map(Number);
    const date = new Date(2000, 0, 1, h, m);
    date.setMinutes(date.getMinutes() + duration);
    return date.toTimeString().substring(0, 5);
}

function resetBooking() {
    currentStep = 1;
    selectedService = null;
    selectedDate = null;
    selectedTime = null;
    goToStep(1);
    // Clear selections in UI
    document.querySelectorAll('.service-option, .time-slot').forEach(el => el.classList.remove('selected'));
    document.getElementById('appointment-date').value = '';
}
