import { supabase } from './supabase.js'

document.addEventListener('DOMContentLoaded', async () => {
    checkSession();
    initLogin();
    initTabs();
    initLogout();
});

async function checkSession() {
    if (supabase.isMock) {
        console.warn('Supabase not configured. Using mock mode.');
        // For development, you can uncomment this to auto-login to the dashboard
        // showAdmin({ email: 'mock-admin@example.com' });
        return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
        showAdmin(session.user);
    } else {
        showLogin();
    }
}

function showLogin() {
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('admin-layout').style.display = 'none';
}

function showAdmin(user) {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('admin-layout').style.display = 'grid';
    document.getElementById('admin-name').innerText = user.email;
    loadAppointments();
}

function initLogin() {
    const form = document.getElementById('login-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('admin-email').value;
        const password = document.getElementById('admin-password').value;
        const btn = form.querySelector('button');
        
        btn.disabled = true;
        btn.innerText = 'Signing In...';

        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            
            // Check if user is actually an admin in our table
            const { data: admin, error: adminErr } = await supabase
                .from('admin_users')
                .select('*')
                .eq('user_id', data.user.id)
                .single();

            if (adminErr || !admin) {
                await supabase.auth.signOut();
                throw new Error('Access denied. Not an admin.');
            }

            showAdmin(data.user);
        } catch (err) {
            alert(err.message);
            btn.disabled = false;
            btn.innerText = 'Sign In';
        }
    });
}

function initLogout() {
    document.getElementById('logout-btn').addEventListener('click', async () => {
        await supabase.auth.signOut();
        showLogin();
    });
}

function initTabs() {
    const items = document.querySelectorAll('.admin-nav-item');
    const tabs = document.querySelectorAll('.tab-content');
    const title = document.getElementById('tab-title');

    items.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = item.getAttribute('data-tab');
            
            items.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            tabs.forEach(t => t.style.display = 'none');
            document.getElementById(`${tabId}-tab`).style.display = 'block';
            
            title.innerText = item.innerText.trim();

            if (tabId === 'appointments') loadAppointments();
            if (tabId === 'services') loadServices();
            if (tabId === 'settings') loadSettings();
        });
    });
}

// Data Fetching
async function loadAppointments() {
    const list = document.getElementById('appointments-list');
    list.innerHTML = '<tr><td colspan="6" style="text-align:center">Loading...</td></tr>';

    try {
        const { data: apps, error } = await supabase
            .from('appointments')
            .select('*, services(name)')
            .order('appointment_date', { ascending: false })
            .order('start_time', { ascending: false });

        if (error) throw error;

        list.innerHTML = apps.map(app => `
            <tr>
                <td>
                    <div style="font-weight: 600">${app.full_name}</div>
                    <div class="text-muted" style="font-size: 0.8rem">${app.email}</div>
                </td>
                <td>${app.services?.name || 'N/A'}</td>
                <td>${app.appointment_date}</td>
                <td>${app.start_time.substring(0, 5)} - ${app.end_time.substring(0, 5)}</td>
                <td><span class="status-badge status-${app.status}">${app.status}</span></td>
                <td>
                    <select onchange="window.updateStatus('${app.id}', this.value)" class="btn-outline" style="padding: 4px 8px; border-radius: 4px;">
                        <option value="pending" ${app.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="confirmed" ${app.status === 'confirmed' ? 'selected' : ''}>Confirm</option>
                        <option value="cancelled" ${app.status === 'cancelled' ? 'selected' : ''}>Cancel</option>
                        <option value="completed" ${app.status === 'completed' ? 'selected' : ''}>Complete</option>
                    </select>
                </td>
            </tr>
        `).join('');

    } catch (err) {
        list.innerHTML = `<tr><td colspan="6" style="color:red">Error: ${err.message}</td></tr>`;
    }
}

window.updateStatus = async (id, status) => {
    try {
        const { error } = await supabase
            .from('appointments')
            .update({ status })
            .eq('id', id);
        if (error) throw error;
        loadAppointments();
    } catch (err) {
        alert('Update failed: ' + err.message);
    }
};

async function loadServices() {
    const list = document.getElementById('services-list');
    list.innerHTML = '<tr><td colspan="5" style="text-align:center">Loading...</td></tr>';

    try {
        const { data: services, error } = await supabase
            .from('services')
            .select('*')
            .order('name');

        if (error) throw error;

        list.innerHTML = services.map(s => `
            <tr>
                <td><strong>${s.name}</strong><br><small class="text-muted">${s.description || ''}</small></td>
                <td>${s.duration_minutes} mins</td>
                <td>$${s.price}</td>
                <td>${s.is_active ? 'Active' : 'Inactive'}</td>
                <td>
                    <button class="btn btn-outline btn-sm">Edit</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        list.innerHTML = `<tr><td colspan="5" style="color:red">Error: ${err.message}</td></tr>`;
    }
}

async function loadSettings() {
    try {
        const { data: settings } = await supabase.from('clinic_settings').select('*').single();
        if (settings) {
            document.getElementById('setting-name').value = settings.clinic_name;
            document.getElementById('setting-email').value = settings.clinic_email || '';
            document.getElementById('setting-phone').value = settings.clinic_phone || '';
        }

        const { data: hours } = await supabase.from('business_hours').select('*').order('weekday');
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const list = document.getElementById('business-hours-list');
        
        list.innerHTML = hours.map(h => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border);">
                <strong>${days[h.weekday]}</strong>
                <div style="display: flex; gap: 10px; align-items: center;">
                    ${h.is_open ? `${h.start_time.substring(0, 5)} - ${h.end_time.substring(0, 5)}` : '<span class="text-muted">Closed</span>'}
                    <button class="btn btn-outline btn-sm">Edit</button>
                </div>
            </div>
        `).join('');

    } catch (err) {
        console.error('Error loading settings:', err);
    }
}
