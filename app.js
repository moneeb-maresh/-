/* ==========================================================================
   State & API Configurations
   ========================================================================== */

// App State
let jobs = [];
let currentUser = null; // Stores { id, name, email } or null
let currentRole = 'seeker'; // 'seeker' or 'employer'
let editingJobId = null;

// Initialize app data from backend database
async function initApp() {
    // 1. Check user session on backend
    await checkUserSession();
    
    // 2. Fetch jobs from database
    await fetchJobs();
    
    // 3. Initial Render
    renderStats();
    renderJobList();
    renderEmployerJobList();
}

async function fetchJobs() {
    try {
        const res = await fetch('/api/jobs');
        if (res.ok) {
            jobs = await res.json();
        } else {
            console.error("Failed to fetch jobs");
        }
    } catch (e) {
        console.error("Error fetching jobs from server", e);
    }
}

async function checkUserSession() {
    try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
            const data = await res.json();
            currentUser = data.user;
        } else {
            currentUser = null;
        }
    } catch (e) {
        console.error("Session check failed", e);
        currentUser = null;
    }
    updateAuthUI();
}

function updateAuthUI() {
    const openAuthModalBtn = document.getElementById('openAuthModalBtn');
    const userProfileMenu = document.getElementById('userProfileMenu');
    const userNameDisplay = document.getElementById('userNameDisplay');
    
    if (currentUser) {
        openAuthModalBtn.classList.add('hidden');
        userProfileMenu.classList.remove('hidden');
        userNameDisplay.textContent = currentUser.name;
    } else {
        openAuthModalBtn.classList.remove('hidden');
        userProfileMenu.classList.add('hidden');
        userNameDisplay.textContent = '';
    }
}

/* ==========================================================================
   DOM Element Selectors
   ========================================================================== */
// Role Switcher Buttons
const roleSeekerBtn = document.getElementById('roleSeekerBtn');
const roleEmployerBtn = document.getElementById('roleEmployerBtn');

// View Sections
const seekerSection = document.getElementById('seekerSection');
const employerSection = document.getElementById('employerSection');

// Statistics Counts
const totalJobsCount = document.getElementById('totalJobsCount');
const totalCompaniesCount = document.getElementById('totalCompaniesCount');

// Seeker List Elements
const jobsGrid = document.getElementById('jobsGrid');
const seekerEmptyState = document.getElementById('seekerEmptyState');
const resultsTitle = document.getElementById('resultsTitle');
const jobsBadge = document.getElementById('jobsBadge');

// Filtering Inputs
const searchInput = document.getElementById('searchInput');
const locationFilter = document.getElementById('locationFilter');
const typeFilter = document.getElementById('typeFilter');
const searchBtn = document.getElementById('searchBtn');
const sortBy = document.getElementById('sortBy');
const resetFiltersBtn = document.getElementById('resetFiltersBtn');

// Employer List Elements
const employerJobsGrid = document.getElementById('employerJobsGrid');
const employerEmptyState = document.getElementById('employerEmptyState');
const myJobsBadge = document.getElementById('myJobsBadge');

// Modal Elements - Add/Edit Job
const jobModal = document.getElementById('jobModal');
const openAddJobModalBtn = document.getElementById('openAddJobModalBtn');
const closeJobModalBtn = document.getElementById('closeJobModalBtn');
const cancelJobModalBtn = document.getElementById('cancelJobModalBtn');
const jobForm = document.getElementById('jobForm');
const modalTitle = document.getElementById('modalTitle');
const firstJobBtn = document.getElementById('firstJobBtn');

// Modal Elements - Job Details
const detailsModal = document.getElementById('detailsModal');
const closeDetailsModalBtn = document.getElementById('closeDetailsModalBtn');
const closeDetailsFooterBtn = document.getElementById('closeDetailsFooterBtn');

// Form Input Values
const jobIdInput = document.getElementById('jobId');
const companyNameInput = document.getElementById('companyName');
const jobTitleInput = document.getElementById('jobTitle');
const jobLocationInput = document.getElementById('jobLocation');
const jobTypeInput = document.getElementById('jobType');
const jobSalaryInput = document.getElementById('jobSalary');
const contactEmailInput = document.getElementById('contactEmail');
const contactPhoneInput = document.getElementById('contactPhone');
const jobDescInput = document.getElementById('jobDesc');

// Detail Modal Fields
const detJobTitle = document.getElementById('detJobTitle');
const detCompanyName = document.getElementById('detCompanyName');
const detJobDate = document.getElementById('detJobDate');
const detJobLocation = document.getElementById('detJobLocation');
const detJobType = document.getElementById('detJobType');
const detJobSalary = document.getElementById('detJobSalary');
const detJobDesc = document.getElementById('detJobDesc');
const contactEmailLink = document.getElementById('contactEmailLink');
const contactEmailText = document.getElementById('contactEmailText');
const contactPhoneLink = document.getElementById('contactPhoneLink');
const contactPhoneText = document.getElementById('contactPhoneText');
const contactWhatsappLink = document.getElementById('contactWhatsappLink');

// Toast Container
const toastContainer = document.getElementById('toastContainer');

// Authentication Modal & Form Elements
const authModal = document.getElementById('authModal');
const openAuthModalBtn = document.getElementById('openAuthModalBtn');
const closeAuthModalBtn = document.getElementById('closeAuthModalBtn');
const tabLoginBtn = document.getElementById('tabLoginBtn');
const tabRegisterBtn = document.getElementById('tabRegisterBtn');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const cancelLoginBtn = document.getElementById('cancelLoginBtn');
const cancelRegisterBtn = document.getElementById('cancelRegisterBtn');
const logoutBtn = document.getElementById('logoutBtn');

/* ==========================================================================
   Render & UI Updates Functions
   ========================================================================== */

// Helper to calculate time passed (in Arabic)
function formatTimeAgo(timestamp) {
    const difference = Date.now() - timestamp;
    const minutes = Math.floor(difference / 60000);
    const hours = Math.floor(difference / 3600000);
    const days = Math.floor(difference / 86400000);

    if (minutes < 1) return 'الآن';
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    if (hours === 1) return 'منذ ساعة';
    if (hours === 2) return 'منذ ساعتين';
    if (hours < 24) return `منذ ${hours} ساعة`;
    if (days === 1) return 'منذ يوم';
    if (days === 2) return 'منذ يومين';
    return `منذ ${days} أيام`;
}

// Render Statistics Counter in Header
function renderStats() {
    totalJobsCount.textContent = jobs.length;
    
    // Count unique employers/companies
    const uniqueCompanies = new Set(jobs.map(job => job.company.toLowerCase().trim()));
    totalCompaniesCount.textContent = uniqueCompanies.size;
}

// Renders the list of jobs for the Job Seeker
function renderJobList() {
    const query = searchInput.value.toLowerCase().trim();
    const selectedLoc = locationFilter.value.toLowerCase();
    const selectedType = typeFilter.value;
    const sortVal = sortBy.value;

    // Filter jobs
    let filteredJobs = jobs.filter(job => {
        // Text Match (Title, Company, or Description)
        const textMatch = !query || 
            job.title.toLowerCase().includes(query) || 
            job.company.toLowerCase().includes(query) ||
            job.desc.toLowerCase().includes(query);
            
        // Location Match
        let locMatch = true;
        if (selectedLoc) {
            if (selectedLoc === 'remote') {
                locMatch = job.location.toLowerCase() === 'remote' || 
                           job.location.includes('عن بعد') || 
                           job.location.toLowerCase().includes('remote');
            } else {
                locMatch = job.location.toLowerCase().includes(selectedLoc);
            }
        }

        // Job Type Match
        const typeMatch = !selectedType || job.type === selectedType;

        return textMatch && locMatch && typeMatch;
    });

    // Sort jobs
    if (sortVal === 'newest') {
        filteredJobs.sort((a, b) => b.date - a.date);
    } else if (sortVal === 'highest-salary') {
        const extractNum = (str) => {
            const match = str ? str.match(/\d+/) : null;
            return match ? parseInt(match[0], 10) : 0;
        };
        filteredJobs.sort((a, b) => extractNum(b.salary) - extractNum(a.salary));
    }

    // Render cards
    jobsGrid.innerHTML = '';
    
    if (filteredJobs.length === 0) {
        seekerEmptyState.classList.remove('hidden');
        jobsBadge.textContent = '0 وظيفة';
        jobsBadge.classList.add('badge-danger');
    } else {
        seekerEmptyState.classList.add('hidden');
        jobsBadge.textContent = `${filteredJobs.length} وظيفة`;
        jobsBadge.classList.remove('badge-danger');

        filteredJobs.forEach(job => {
            const card = document.createElement('div');
            card.className = 'job-card';
            
            const isRemote = job.location.toLowerCase() === 'remote' || job.location.includes('عن بعد');
            const locText = isRemote ? 'عن بُعد' : job.location;
            
            card.innerHTML = `
                <div>
                    <div class="job-card-header">
                        <div class="job-company-icon">
                            <i class="fa-solid fa-briefcase"></i>
                        </div>
                        <div class="job-title-wrapper">
                            <h4 class="job-card-title">${job.title}</h4>
                            <span class="job-card-company">${job.company}</span>
                        </div>
                        <span class="time-stamp">
                            <i class="fa-regular fa-clock"></i>
                            ${formatTimeAgo(job.date)}
                        </span>
                    </div>

                    <div class="job-card-badges">
                        <span class="card-badge card-badge-loc">
                            <i class="fa-solid fa-location-dot"></i>
                            ${locText}
                        </span>
                        <span class="card-badge card-badge-type">
                            <i class="fa-solid fa-user-clock"></i>
                            ${job.type}
                        </span>
                        ${job.salary ? `
                        <span class="card-badge card-badge-salary">
                            <i class="fa-solid fa-money-bill-wave"></i>
                            ${job.salary}
                        </span>` : ''}
                    </div>

                    <p class="job-card-desc">${job.desc}</p>
                </div>

                <div class="job-card-footer">
                    <button class="btn btn-primary btn-full view-details-btn" data-id="${job.id}">
                        <span>عرض التفاصيل والتواصل</span>
                        <i class="fa-solid fa-circle-info"></i>
                    </button>
                </div>
            `;
            jobsGrid.appendChild(card);
        });
    }

    // Attach details click event listeners
    document.querySelectorAll('#jobsGrid .view-details-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            openDetailsModal(id);
        });
    });
}

// Renders the list of jobs for the Employer view
function renderEmployerJobList() {
    employerJobsGrid.innerHTML = '';
    myJobsBadge.textContent = `${jobs.length} وظيفة`;

    if (jobs.length === 0) {
        employerEmptyState.classList.remove('hidden');
    } else {
        employerEmptyState.classList.add('hidden');

        // Show newest first
        const sortedJobs = [...jobs].sort((a, b) => b.date - a.date);

        sortedJobs.forEach(job => {
            const card = document.createElement('div');
            card.className = 'job-card';
            
            const isRemote = job.location.toLowerCase() === 'remote' || job.location.includes('عن بعد');
            const locText = isRemote ? 'عن بُعد' : job.location;

            // Authorization: Hide Edit/Delete buttons if user is not the owner
            const isOwner = currentUser && job.userId === currentUser.id;

            card.innerHTML = `
                <div>
                    <div class="job-card-header">
                        <div class="job-company-icon" style="color: var(--color-accent); background: rgba(16, 185, 129, 0.05);">
                            <i class="fa-solid fa-building"></i>
                        </div>
                        <div class="job-title-wrapper">
                            <h4 class="job-card-title">${job.title}</h4>
                            <span class="job-card-company">${job.company}</span>
                        </div>
                        <span class="time-stamp">
                            <i class="fa-regular fa-calendar"></i>
                            ${formatTimeAgo(job.date)}
                        </span>
                    </div>

                    <div class="job-card-badges">
                        <span class="card-badge card-badge-loc">
                            <i class="fa-solid fa-location-dot"></i>
                            ${locText}
                        </span>
                        <span class="card-badge card-badge-type">
                            <i class="fa-solid fa-user-clock"></i>
                            ${job.type}
                        </span>
                        ${job.salary ? `
                        <span class="card-badge card-badge-salary">
                            <i class="fa-solid fa-money-bill-wave"></i>
                            ${job.salary}
                        </span>` : ''}
                    </div>

                    <p class="job-card-desc">${job.desc}</p>
                </div>

                ${isOwner ? `
                <div class="job-card-footer">
                    <button class="btn btn-edit edit-job-btn" data-id="${job.id}">
                        <i class="fa-regular fa-pen-to-square"></i>
                        <span>تعديل</span>
                    </button>
                    <button class="btn btn-danger delete-job-btn" data-id="${job.id}">
                        <i class="fa-regular fa-trash-can"></i>
                        <span>حذف</span>
                    </button>
                </div>
                ` : ''}
            `;
            employerJobsGrid.appendChild(card);
        });
    }

    // Attach edit and delete listeners
    document.querySelectorAll('.edit-job-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            openEditJobModal(id);
        });
    });

    document.querySelectorAll('.delete-job-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            deleteJob(id);
        });
    });
}

/* ==========================================================================
   Interactivity & Event Handlers
   ========================================================================== */

// Switch Active Role Tab
function setRole(role) {
    currentRole = role;
    if (role === 'seeker') {
        roleSeekerBtn.classList.add('active');
        roleEmployerBtn.classList.remove('active');
        seekerSection.classList.add('active');
        employerSection.classList.remove('active');
        renderJobList();
    } else {
        roleEmployerBtn.classList.add('active');
        roleSeekerBtn.classList.remove('active');
        employerSection.classList.add('active');
        seekerSection.classList.remove('active');
        renderEmployerJobList();
    }
}

// Show Custom Toast Notification
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-check';
    if (type === 'danger') iconClass = 'fa-circle-exclamation';
    if (type === 'info') iconClass = 'fa-circle-info';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('toast-out');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 4000);
}

// Open Details Modal
function openDetailsModal(id) {
    const job = jobs.find(j => j.id === id);
    if (!job) return;

    detJobTitle.textContent = job.title;
    detCompanyName.textContent = job.company;
    detJobDate.textContent = formatTimeAgo(job.date);
    
    const isRemote = job.location.toLowerCase() === 'remote' || job.location.includes('عن بعد');
    detJobLocation.querySelector('.text').textContent = isRemote ? 'عن بُعد' : job.location;
    detJobType.querySelector('.text').textContent = job.type;
    detJobSalary.querySelector('.text').textContent = job.salary ? job.salary : 'غير محدد';
    detJobDesc.textContent = job.desc;

    contactEmailLink.href = `mailto:${job.contactEmail}?subject=بخصوص وظيفة ${job.title}`;
    contactEmailText.textContent = job.contactEmail;

    contactPhoneLink.href = `tel:${job.contactPhone}`;
    contactPhoneText.textContent = job.contactPhone;

    const cleanPhone = job.contactPhone.replace(/\s+/g, '').replace('+', '');
    const waText = encodeURIComponent(`مرحباً، أنا مهتم بالتقديم لوظيفة "${job.title}" المعلنة عبر منصة فرصتي.`);
    contactWhatsappLink.href = `https://wa.me/${cleanPhone}?text=${waText}`;

    detailsModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeDetailsModal() {
    detailsModal.classList.remove('active');
    document.body.style.overflow = '';
}

// Open Modal to Add New Job
function openAddJobModal() {
    if (!currentUser) {
        showToast("يرجى تسجيل الدخول أولاً لتتمكن من إضافة وظيفة.", "info");
        openAuthModal();
        return;
    }
    
    editingJobId = null;
    modalTitle.textContent = "إضافة فرصة عمل جديدة";
    jobForm.reset();
    jobIdInput.value = "";
    
    jobModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Open Modal to Edit Existing Job
function openEditJobModal(id) {
    if (!currentUser) {
        showToast("يرجى تسجيل الدخول أولاً للمتابعة.", "danger");
        openAuthModal();
        return;
    }
    
    const job = jobs.find(j => j.id === id);
    if (!job) return;
    
    // Auth Check
    if (job.userId !== currentUser.id) {
        showToast("ليس لديك صلاحية لتعديل هذه الوظيفة.", "danger");
        return;
    }

    editingJobId = id;
    modalTitle.textContent = "تعديل فرصة عمل";
    
    jobIdInput.value = job.id;
    companyNameInput.value = job.company;
    jobTitleInput.value = job.title;
    jobLocationInput.value = job.location;
    jobTypeInput.value = job.type;
    jobSalaryInput.value = job.salary || "";
    contactEmailInput.value = job.contactEmail;
    contactPhoneInput.value = job.contactPhone;
    jobDescInput.value = job.desc;

    jobModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeJobModal() {
    jobModal.classList.remove('active');
    document.body.style.overflow = '';
}

// Form Submission (Create or Edit Job via Backend API)
async function handleFormSubmit(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast("يرجى تسجيل الدخول أولاً للمتابعة.", "danger");
        openAuthModal();
        return;
    }
    
    const id = jobIdInput.value;
    const company = companyNameInput.value.trim();
    const title = jobTitleInput.value.trim();
    const location = jobLocationInput.value.trim();
    const type = jobTypeInput.value;
    const salary = jobSalaryInput.value.trim();
    const contactEmail = contactEmailInput.value.trim();
    const contactPhone = contactPhoneInput.value.trim();
    const desc = jobDescInput.value.trim();

    const jobData = {
        company,
        title,
        location,
        type,
        salary: salary || null,
        contactEmail,
        contactPhone,
        desc
    };

    try {
        if (id) {
            // Edit flow
            const res = await fetch(`/api/jobs/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(jobData)
            });
            const data = await res.json();
            
            if (res.ok) {
                showToast("تم تحديث معلومات الوظيفة بنجاح!");
                closeJobModal();
                await fetchJobs();
                renderStats();
                renderJobList();
                renderEmployerJobList();
            } else {
                showToast(data.error || "حدث خطأ أثناء تعديل الوظيفة.", "danger");
            }
        } else {
            // Create flow
            const res = await fetch('/api/jobs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(jobData)
            });
            const data = await res.json();
            
            if (res.ok) {
                showToast("تم نشر الوظيفة بنجاح وتوفيرها للباحثين!");
                closeJobModal();
                await fetchJobs();
                renderStats();
                renderJobList();
                renderEmployerJobList();
            } else {
                showToast(data.error || "حدث خطأ أثناء إضافة الوظيفة.", "danger");
            }
        }
    } catch (err) {
        console.error(err);
        showToast("حدث خطأ أثناء الاتصال بالخادم.", "danger");
    }
}

// Delete a Job Opportunity via Backend API
async function deleteJob(id) {
    if (!currentUser) {
        showToast("يرجى تسجيل الدخول أولاً.", "danger");
        openAuthModal();
        return;
    }

    if (confirm("هل أنت متأكد من رغبتك في حذف هذه الوظيفة بشكل نهائي؟")) {
        try {
            const res = await fetch(`/api/jobs/${id}`, {
                method: 'DELETE'
            });
            const data = await res.json();
            
            if (res.ok) {
                showToast("تم حذف فرصة العمل بنجاح.", "danger");
                await fetchJobs();
                renderStats();
                renderJobList();
                renderEmployerJobList();
            } else {
                showToast(data.error || "حدث خطأ أثناء حذف الوظيفة.", "danger");
            }
        } catch (err) {
            console.error(err);
            showToast("حدث خطأ أثناء الاتصال بالخادم.", "danger");
        }
    }
}

// Reset search and filter fields
function resetFilters() {
    searchInput.value = '';
    locationFilter.value = '';
    typeFilter.value = '';
    renderJobList();
}

/* ==========================================================================
   AUTHENTICATION FUNCTIONS
   ========================================================================== */

function openAuthModal() {
    switchAuthTab('login');
    loginForm.reset();
    registerForm.reset();
    authModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeAuthModal() {
    authModal.classList.remove('active');
    document.body.style.overflow = '';
}

function switchAuthTab(tab) {
    if (tab === 'login') {
        tabLoginBtn.classList.add('active');
        tabLoginBtn.style.color = 'var(--color-primary)';
        tabLoginBtn.style.borderBottom = '2px solid var(--color-primary)';
        
        tabRegisterBtn.classList.remove('active');
        tabRegisterBtn.style.color = 'var(--color-text-muted)';
        tabRegisterBtn.style.borderBottom = 'none';
        
        loginForm.style.display = 'flex';
        registerForm.style.display = 'none';
    } else {
        tabRegisterBtn.classList.add('active');
        tabRegisterBtn.style.color = 'var(--color-primary)';
        tabRegisterBtn.style.borderBottom = '2px solid var(--color-primary)';
        
        tabLoginBtn.classList.remove('active');
        tabLoginBtn.style.color = 'var(--color-text-muted)';
        tabLoginBtn.style.borderBottom = 'none';
        
        registerForm.style.display = 'flex';
        loginForm.style.display = 'none';
    }
}

async function handleLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok) {
            currentUser = data.user;
            showToast("تم تسجيل الدخول بنجاح!");
            closeAuthModal();
            updateAuthUI();
            renderEmployerJobList();
        } else {
            showToast(data.error || "فشل تسجيل الدخول", "danger");
        }
    } catch (err) {
        console.error(err);
        showToast("حدث خطأ أثناء الاتصال بالخادم.", "danger");
    }
}

async function handleRegisterSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;

    try {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        const data = await res.json();

        if (res.ok) {
            currentUser = data.user;
            showToast("تم تسجيل الحساب بنجاح!");
            closeAuthModal();
            updateAuthUI();
            renderEmployerJobList();
        } else {
            showToast(data.error || "فشل تسجيل الحساب", "danger");
        }
    } catch (err) {
        console.error(err);
        showToast("حدث خطأ أثناء الاتصال بالخادم.", "danger");
    }
}

async function handleLogout() {
    try {
        const res = await fetch('/api/auth/logout', { method: 'POST' });
        if (res.ok) {
            currentUser = null;
            showToast("تم تسجيل الخروج بنجاح.");
            updateAuthUI();
            renderEmployerJobList();
        } else {
            showToast("فشل تسجيل الخروج.", "danger");
        }
    } catch (err) {
        console.error(err);
        showToast("حدث خطأ أثناء الاتصال بالخادم.", "danger");
    }
}

/* ==========================================================================
   Setup Event Listeners
   ========================================================================== */

// Role Buttons Tab Switching
roleSeekerBtn.addEventListener('click', () => setRole('seeker'));
roleEmployerBtn.addEventListener('click', () => setRole('employer'));

// Modal Controls - Add Job Form
openAddJobModalBtn.addEventListener('click', openAddJobModal);
closeJobModalBtn.addEventListener('click', closeJobModal);
cancelJobModalBtn.addEventListener('click', closeJobModal);
jobForm.addEventListener('submit', handleFormSubmit);
firstJobBtn.addEventListener('click', openAddJobModal);

// Modal Controls - Details Popups
closeDetailsModalBtn.addEventListener('click', closeDetailsModal);
closeDetailsFooterBtn.addEventListener('click', closeDetailsModal);

// Authentication Event Listeners
openAuthModalBtn.addEventListener('click', openAuthModal);
closeAuthModalBtn.addEventListener('click', closeAuthModal);
cancelLoginBtn.addEventListener('click', closeAuthModal);
cancelRegisterBtn.addEventListener('click', closeAuthModal);
tabLoginBtn.addEventListener('click', () => switchAuthTab('login'));
tabRegisterBtn.addEventListener('click', () => switchAuthTab('register'));
loginForm.addEventListener('submit', handleLoginSubmit);
registerForm.addEventListener('submit', handleRegisterSubmit);
logoutBtn.addEventListener('click', handleLogout);

// Close Modals when clicking outside the modal-card
window.addEventListener('click', (e) => {
    if (e.target === jobModal) closeJobModal();
    if (e.target === detailsModal) closeDetailsModal();
    if (e.target === authModal) closeAuthModal();
});

// Search & Filter Events
searchBtn.addEventListener('click', renderJobList);
searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') renderJobList();
});
locationFilter.addEventListener('change', renderJobList);
typeFilter.addEventListener('change', renderJobList);
sortBy.addEventListener('change', renderJobList);
resetFiltersBtn.addEventListener('click', resetFilters);

// Bootstrapping the app
document.addEventListener('DOMContentLoaded', initApp);
