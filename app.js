// app.js - Main Application Logic & Controller

const app = {
  // App State
  currentUser: null,
  tempRegisterAdmin: null,
  tempSubjects: [],
  generatedOtp: null,
  recoveryEmail: null,
  charts: {},

  // Init
  init() {
    this.populateDropdowns();
    this.navigateTo("landing");
    
    // Check if session exists in localStorage
    const savedUser = localStorage.getItem("active_user");
    if (savedUser) {
      this.currentUser = JSON.parse(savedUser);
      this.handlePostLoginRedirect();
    }
  },

  // Navigate to different screens
  navigateTo(screenId) {
    // Hide all screens
    document.querySelectorAll(".screen").forEach(screen => {
      screen.classList.remove("active");
    });

    // Show target screen
    const target = document.getElementById(`screen-${screenId}`);
    if (target) {
      target.classList.add("active");
      window.scrollTo(0, 0);
    }

    // Header logic
    const headerNav = document.getElementById("navUserInfo");
    if (this.currentUser) {
      headerNav.style.display = "flex";
      const badgeText = document.getElementById("userBadgeText");
      const badgeDot = document.getElementById("userBadgeDot");
      
      if (this.currentUser.role === "student") {
        badgeText.textContent = `Student (${this.currentUser.rollNo})`;
        badgeDot.style.backgroundColor = "var(--secondary)";
      } else {
        badgeText.textContent = `${this.currentUser.username} (${this.currentUser.role.toUpperCase()})`;
        badgeDot.style.backgroundColor = "var(--primary)";
      }
    } else {
      headerNav.style.display = "none";
    }

    // Trigger screen-specific view configurations
    if (screenId === "admin-dashboard") {
      this.setupDashboard();
    } else if (screenId === "student-feedback") {
      this.setupFeedbackForm();
    }
  },

  // Populate static dropdown values
  populateDropdowns() {
    const studentDeptSelect = document.getElementById("studentDept");
    const regDeptSelect = document.getElementById("regDept");
    const filterDeptSelect = document.getElementById("filterDept");

    // Clear and populate student dept
    studentDeptSelect.innerHTML = `<option value="" disabled selected>Select Department</option>`;
    DEPARTMENTS.forEach(dept => {
      studentDeptSelect.innerHTML += `<option value="${dept}">${dept}</option>`;
    });

    // Clear and populate register dept
    regDeptSelect.innerHTML = `<option value="" disabled selected>Select Department</option>`;
    DEPARTMENTS.forEach(dept => {
      regDeptSelect.innerHTML += `<option value="${dept}">${dept}</option>`;
    });

    // Clear and populate filter dept
    filterDeptSelect.innerHTML = `<option value="ALL">All Departments</option>`;
    DEPARTMENTS.forEach(dept => {
      filterDeptSelect.innerHTML += `<option value="${dept}">${dept}</option>`;
    });
  },

  // Show customized alert message as a toast
  showToast(message, type = "success", duration = 4000) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    let icon = "fa-circle-check";
    if (type === "warning") icon = "fa-circle-exclamation";
    if (type === "error") icon = "fa-circle-xmark";

    toast.innerHTML = `
      <i class="fa-solid ${icon}"></i>
      <div class="toast-message">${message}</div>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = "fadeIn 0.3s reverse ease-out forwards";
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  // ================= ADMIN REGISTER & ONBOARDING =================

  // Handle dropdown change on role selection
  handleRegRoleChange() {
    const role = document.getElementById("regRole").value;
    const deptContainer = document.getElementById("regDeptContainer");
    const regDept = document.getElementById("regDept");
    
    if (role === "principal") {
      deptContainer.style.display = "none";
      regDept.removeAttribute("required");
      regDept.value = "";
    } else {
      deptContainer.style.display = "block";
      regDept.setAttribute("required", "required");
    }
  },

  // File Upload reader
  handleIdUpload(event) {
    const file = event.target.files[0];
    const previewContainer = document.getElementById("regIdPreview");
    
    if (file) {
      if (!file.type.startsWith("image/")) {
        this.showToast("Please upload an image file.", "error");
        event.target.value = "";
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        previewContainer.innerHTML = `
          <img src="${e.target.result}" alt="ID Card Preview">
          <button type="button" class="file-preview-remove" onclick="app.removeIdUpload()">&times;</button>
        `;
        previewContainer.style.display = "block";
      };
      reader.readAsDataURL(file);
    }
  },

  removeIdUpload() {
    const fileInput = document.getElementById("regIdFile");
    const previewContainer = document.getElementById("regIdPreview");
    fileInput.value = "";
    previewContainer.innerHTML = "";
    previewContainer.style.display = "none";
  },

  // Register form handler
  handleAdminRegister(event) {
    event.preventDefault();
    
    const username = document.getElementById("regUsername").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const role = document.getElementById("regRole").value;
    const department = role === "principal" ? "" : document.getElementById("regDept").value;
    const previewImg = document.querySelector("#regIdPreview img");

    // Gmail check
    if (!email.toLowerCase().endsWith("@gmail.com")) {
      this.showToast("Registration is restricted to @gmail.com accounts only.", "error");
      return;
    }

    // Duplicate check
    const admins = DB.getAdmins();
    if (admins.some(a => a.email.toLowerCase() === email.toLowerCase())) {
      this.showToast("An account with this Gmail already exists.", "error");
      return;
    }

    if (!previewImg) {
      this.showToast("Please upload your faculty ID card photo.", "error");
      return;
    }

    // Save temporary data
    this.tempRegisterAdmin = {
      username,
      email,
      password,
      role,
      department,
      idCardPhoto: previewImg.src,
      subjects: []
    };

    // Reset Onboarding Tags
    this.tempSubjects = [];
    this.renderOnboardTags();

    // Configure onboarding layout
    const onboardTitle = document.getElementById("onboardTitle");
    const onboardDesc = document.getElementById("onboardDesc");
    const btnSkip = document.getElementById("btnOnboardSkip");

    if (role === "principal") {
      onboardTitle.textContent = "Principal Onboarding Options";
      onboardDesc.innerHTML = `As a <strong>Principal</strong>, you have full system access. You can configure administrative subjects now, or skip this step entirely.`;
      btnSkip.style.display = "inline-flex";
    } else {
      onboardTitle.textContent = "Configure Teaching Subjects";
      onboardDesc.innerHTML = `Welcome <strong>${username}</strong>! Please enter the subjects you are teaching in the <strong>${department}</strong> department. You can enter multiple subjects.`;
      btnSkip.style.display = "none";
    }

    this.navigateTo("onboard-subjects");
  },

  // Onboarding Subjects Management
  renderOnboardTags() {
    const container = document.getElementById("onboardTagsContainer");
    container.innerHTML = "";
    
    if (this.tempSubjects.length === 0) {
      container.innerHTML = `<span style="color: var(--text-dark); font-size: 0.85rem; padding: 0.25rem;">No subjects added yet.</span>`;
      return;
    }

    this.tempSubjects.forEach((sub, idx) => {
      container.innerHTML += `
        <div class="subject-tag">
          <span>${sub}</span>
          <button type="button" onclick="app.removeOnboardTag(${idx})"><i class="fa-solid fa-xmark"></i></button>
        </div>
      `;
    });
  },

  addSubjectFromInput() {
    const input = document.getElementById("subjectInput");
    const value = input.value.trim();
    if (value) {
      if (this.tempSubjects.includes(value)) {
        this.showToast("Subject is already added.", "warning");
        return;
      }
      this.tempSubjects.push(value);
      input.value = "";
      this.renderOnboardTags();
    }
  },

  removeOnboardTag(index) {
    this.tempSubjects.splice(index, 1);
    this.renderOnboardTags();
  },

  handleOnboardSubjects(event) {
    event.preventDefault();

    if (this.tempSubjects.length === 0 && this.tempRegisterAdmin.role !== "principal") {
      this.showToast("Please enter at least one subject to complete registration.", "error");
      return;
    }

    this.tempRegisterAdmin.subjects = [...this.tempSubjects];
    
    // Write to database
    DB.addAdmin(this.tempRegisterAdmin);
    
    // Login
    this.currentUser = this.tempRegisterAdmin;
    localStorage.setItem("active_user", JSON.stringify(this.currentUser));
    
    this.showToast("Registration and Onboarding completed successfully!", "success");
    
    // Clear registration forms
    document.getElementById("adminRegisterForm").reset();
    this.removeIdUpload();
    this.tempRegisterAdmin = null;
    this.tempSubjects = [];
    
    this.navigateTo("admin-dashboard");
  },

  skipOnboardSubjects() {
    if (this.tempRegisterAdmin.role !== "principal") return;
    
    this.tempRegisterAdmin.subjects = [];
    
    // Write to database
    DB.addAdmin(this.tempRegisterAdmin);
    
    // Login
    this.currentUser = this.tempRegisterAdmin;
    localStorage.setItem("active_user", JSON.stringify(this.currentUser));
    
    this.showToast("Registration completed. Onboarding skipped.", "success");
    
    document.getElementById("adminRegisterForm").reset();
    this.removeIdUpload();
    this.tempRegisterAdmin = null;
    this.tempSubjects = [];
    
    this.navigateTo("admin-dashboard");
  },

  // ================= ADMIN LOGIN & FORGOT PASSWORD =================

  handleAdminLogin(event) {
    event.preventDefault();
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    const admins = DB.getAdmins();
    const matched = admins.find(a => a.email.toLowerCase() === email.toLowerCase() && a.password === password);

    if (matched) {
      this.currentUser = matched;
      localStorage.setItem("active_user", JSON.stringify(this.currentUser));
      this.showToast(`Welcome back, ${matched.username}!`, "success");
      document.getElementById("adminLoginForm").reset();
      this.navigateTo("admin-dashboard");
    } else {
      this.showToast("Invalid email or password.", "error");
    }
  },

  // Forgot Password Dialog management
  openForgotPwdModal() {
    document.getElementById("recoveryEmail").value = "";
    document.getElementById("recoveryOtp").value = "";
    document.getElementById("recoveryNewPassword").value = "";
    
    document.getElementById("pwdStep1").style.display = "block";
    document.getElementById("pwdStep2").style.display = "none";
    
    document.getElementById("modalForgotPwd").classList.add("active");
  },

  closeForgotPwdModal() {
    document.getElementById("modalForgotPwd").classList.remove("active");
    this.generatedOtp = null;
    this.recoveryEmail = null;
  },

  sendRecoveryOtp() {
    const email = document.getElementById("recoveryEmail").value.trim();
    
    if (!email) {
      this.showToast("Please enter your Gmail address.", "warning");
      return;
    }

    const admins = DB.getAdmins();
    const matched = admins.find(a => a.email.toLowerCase() === email.toLowerCase());

    if (!matched) {
      this.showToast("No account is registered with this Gmail.", "error");
      return;
    }

    // Generate random 6-digit OTP
    this.generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    this.recoveryEmail = email;

    // Advance layout
    document.getElementById("pwdStep1").style.display = "none";
    document.getElementById("pwdStep2").style.display = "block";

    // Show simulated OTP in a warning toast so the user can easily copy/read it!
    this.showToast(`[SIMULATION] OTP sent to Gmail: ${this.generatedOtp}`, "warning", 8000);
  },

  verifyOtpAndResetPassword() {
    const otpInput = document.getElementById("recoveryOtp").value.trim();
    const newPwd = document.getElementById("recoveryNewPassword").value;

    if (otpInput !== this.generatedOtp) {
      this.showToast("Invalid OTP code. Please check and try again.", "error");
      return;
    }

    if (newPwd.length < 6) {
      this.showToast("Password must be at least 6 characters long.", "warning");
      return;
    }

    // Save
    const success = DB.resetAdminPassword(this.recoveryEmail, newPwd);
    if (success) {
      this.showToast("Password reset successfully. You can now login.", "success");
      this.closeForgotPwdModal();
      
      // Auto populate the email field
      document.getElementById("adminEmail").value = this.recoveryEmail;
      document.getElementById("adminPassword").value = "";
    } else {
      this.showToast("Error updating password.", "error");
    }
  },

  // ================= STUDENT LOGIN & FEEDBACK =================

  handleStudentLogin(event) {
    event.preventDefault();
    const rollNo = document.getElementById("studentRoll").value.trim();
    const dept = document.getElementById("studentDept").value;
    const attendanceVal = parseFloat(document.getElementById("studentAttendance").value);

    // CRITICAL REQUIREMENT: Attendance limit is strictly >= 75%
    // "dont show the attendance percentage limit in the dash board and dont show any example in the dash board if it is less than the 75%then the login should be invalid"
    if (isNaN(attendanceVal) || attendanceVal < 75) {
      // Hide the reason. Present as a generic invalid/ineligible notification
      this.showToast("Invalid credentials or student not eligible to log in.", "error");
      return;
    }

    // Login Student
    this.currentUser = {
      role: "student",
      rollNo,
      department: dept,
      attendance: attendanceVal
    };

    localStorage.setItem("active_user", JSON.stringify(this.currentUser));
    this.showToast("Student Portal accessed.", "success");
    document.getElementById("studentLoginForm").reset();
    
    this.navigateTo("student-feedback");
  },

  // Set up feedback form selectors
  setupFeedbackForm() {
    document.getElementById("feedbackFaculty").value = "";
    document.getElementById("feedbackSubject").value = "";
    document.getElementById("feedbackText").value = "";
  },

  // Handle Feedback Submission
  handleFeedbackSubmit(event) {
    event.preventDefault();

    const facultyName = document.getElementById("feedbackFaculty").value.trim();
    const subject = document.getElementById("feedbackSubject").value.trim();
    const text = document.getElementById("feedbackText").value.trim();

    // Run custom sentiment analysis
    const sentiment = this.analyzeSentiment(text);

    // Save feedback
    const feedbackObj = {
      id: "fb_" + Date.now(),
      department: this.currentUser.department,
      subject: subject,
      facultyName: facultyName,
      feedbackText: text,
      sentiment: sentiment,
      attendance: this.currentUser.attendance, // Saved but hidden from student
      academicYear: "2025-2026", // Current Active Year
      date: new Date().toISOString()
    };

    DB.addFeedback(feedbackObj);

    // Change Layout to Confirmation State
    const confirmAttendance = document.getElementById("confirmAttendanceDisplay");
    confirmAttendance.textContent = `${this.currentUser.attendance}%`;
    
    this.navigateTo("student-confirm");
    
    // Clear forms
    document.getElementById("feedbackForm").reset();
  },

  // Sentiment Analysis Lexicon Algorithm
  analyzeSentiment(text) {
    const textLower = text.toLowerCase();
    
    const positiveWords = ["great", "excellent", "good", "clear", "helpful", "perfect", "awesome", "supportive", "nice", "enjoy", "structured", "understandable"];
    const negativeWords = ["poor", "bad", "fast", "unclear", "boring", "slow", "worst", "hard", "difficult", "confusing", "rude", "frustrated", "unfair"];

    let posCount = 0;
    let negCount = 0;

    positiveWords.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'g');
      const matches = textLower.match(regex);
      if (matches) posCount += matches.length;
    });

    negativeWords.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'g');
      const matches = textLower.match(regex);
      if (matches) negCount += matches.length;
    });

    if (posCount > negCount) return "positive";
    if (negCount > posCount) return "negative";
    return "neutral";
  },

  // ================= ADMIN DASHBOARD VIEWPORT =================

  setupDashboard() {
    if (!this.currentUser || this.currentUser.role === "student") {
      this.navigateTo("landing");
      return;
    }

    // Setup profile details
    document.getElementById("dashAdminAvatar").src = this.currentUser.idCardPhoto || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100' height='100' fill='%236366f1'/></svg>";
    document.getElementById("dashAdminName").textContent = this.currentUser.username;
    document.getElementById("dashAdminRole").textContent = this.currentUser.role.toUpperCase();
    
    const deptDisplay = document.getElementById("dashAdminDept");
    if (this.currentUser.role === "principal") {
      deptDisplay.textContent = "All Departments Access";
    } else {
      deptDisplay.textContent = this.currentUser.department;
    }

    // Toggle subjects menu visibility (Principal and others can manage their teaching subjects, but tab labels vary slightly)
    const navItemSubjects = document.getElementById("navItemSubjects");
    navItemSubjects.style.display = "flex";

    // Setup Department Filtering options
    const filterDept = document.getElementById("filterDept");
    if (this.currentUser.role === "principal") {
      filterDept.disabled = false;
      filterDept.value = "ALL";
    } else {
      // HOD and others locked to their own department
      filterDept.value = this.currentUser.department;
      filterDept.disabled = true;
    }

    // Load initial tab
    this.switchDashTab("feedbacks", document.querySelector(".admin-nav-item"));
  },

  switchDashTab(tabId, btnElement) {
    // Toggle navigation classes
    document.querySelectorAll(".admin-nav-item").forEach(item => {
      item.classList.remove("active");
    });
    if (btnElement) btnElement.classList.add("active");

    // Toggle panes
    document.querySelectorAll(".dash-content-pane").forEach(pane => {
      pane.classList.remove("active");
    });
    document.getElementById(`pane-${tabId}`).classList.add("active");

    // Load configurations depending on the tab
    if (tabId === "feedbacks") {
      this.renderFeedbacksList();
    } else if (tabId === "analytics") {
      this.renderAnalyticsDashboard();
    } else if (tabId === "subjects") {
      this.setupSubjectsEdit();
    }
  },

  // Filter feedback records depending on user role and department selector
  getFilteredFeedbacks() {
    const rawFeedbacks = DB.getFeedbacks();
    const filterDept = document.getElementById("filterDept").value;

    let filtered = [...rawFeedbacks];

    // 1. Role-based checks
    if (this.currentUser.role === "principal") {
      // Principal has all access. Filter only by the dashboard dropdown select.
      if (filterDept !== "ALL") {
        filtered = filtered.filter(f => f.department === filterDept);
      }
    } else if (this.currentUser.role === "hod") {
      // HOD can see feedbacks *only* matching their department
      filtered = filtered.filter(f => f.department === this.currentUser.department);
    } else {
      // Faculty & Lab Faculty can see *only* feedbacks matching their own subjects
      const teachingSubjects = this.currentUser.subjects || [];
      filtered = filtered.filter(f => f.department === this.currentUser.department && teachingSubjects.includes(f.subject));
    }

    return filtered;
  },

  renderFeedbacksList() {
    const listContainer = document.getElementById("dashFeedbackList");
    listContainer.innerHTML = "";

    const feedbacks = this.getFilteredFeedbacks();

    if (feedbacks.length === 0) {
      listContainer.innerHTML = `
        <div style="text-align: center; padding: 3rem; color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 2.5rem; margin-bottom: 1rem; opacity: 0.5;"></i>
          <p>No feedback entries matching your criteria were found.</p>
        </div>
      `;
      return;
    }

    feedbacks.forEach(fb => {
      const dateString = new Date(fb.date).toLocaleDateString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric'
      });

      listContainer.innerHTML += `
        <div class="feedback-row-card">
          <div class="feedback-row-header">
            <div class="feedback-row-info">
              <span class="feedback-badge-dept">${fb.department}</span>
              <span class="feedback-badge-subject">${fb.subject}</span>
              <span class="feedback-tag-sentiment sentiment-${fb.sentiment}">${fb.sentiment}</span>
            </div>
            <!-- ATTENDANCE ACCESSIBLE ONLY TO ADMINS -->
            <span class="feedback-attendance-pill">Attendance: ${fb.attendance}%</span>
          </div>

          <div class="feedback-text-content">
            "${fb.feedbackText}"
          </div>

          <div class="feedback-meta">
            <span>Instructor: <strong>${fb.facultyName}</strong></span>
            <div style="display: flex; gap: 1rem; align-items: center;">
              <span>${dateString}</span>
              <button class="btn-share" onclick="app.shareFeedback('${fb.id}')">
                <i class="fa-solid fa-share-nodes"></i> Share
              </button>
            </div>
          </div>
        </div>
      `;
    });
  },

  handleDashboardFilter() {
    this.renderFeedbacksList();
  },

  // Copy/Share handler
  shareFeedback(fbId) {
    const feedbacks = DB.getFeedbacks();
    const fb = feedbacks.find(f => f.id === fbId);
    if (!fb) return;

    const shareText = `[Student Feedback System]\nSubject: ${fb.subject}\nSentiment: ${fb.sentiment.toUpperCase()}\nFeedback: "${fb.feedbackText}"\nInstructor: ${fb.facultyName}`;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).then(() => {
        this.showToast("Feedback copy formatted. Copied to Clipboard!", "success");
      }).catch(() => {
        this.showToast("Unable to copy to clipboard.", "error");
      });
    } else {
      // Fallback
      alert(shareText);
    }
  },

  // ================= VISUAL ANALYTICS GRAPHICS =================

  renderAnalyticsDashboard() {
    const feedbacks = this.getFilteredFeedbacks();
    
    const total = feedbacks.length;
    const positive = feedbacks.filter(f => f.sentiment === "positive").length;
    const neutral = feedbacks.filter(f => f.sentiment === "neutral").length;
    const negative = feedbacks.filter(f => f.sentiment === "negative").length;

    // Set metrics display
    document.getElementById("statPositivePct").textContent = total > 0 ? `${Math.round((positive/total)*100)}%` : "0%";
    document.getElementById("statNeutralPct").textContent = total > 0 ? `${Math.round((neutral/total)*100)}%` : "0%";
    document.getElementById("statNegativePct").textContent = total > 0 ? `${Math.round((negative/total)*100)}%` : "0%";

    // Render Charts
    this.renderCircleChart(positive, neutral, negative);
    this.renderAcademicYearsChart(feedbacks);
    this.renderMonthlyTrendChart(feedbacks);
  },

  renderCircleChart(pos, neu, neg) {
    const ctx = document.getElementById("chartSentimentPie").getContext("2d");

    if (this.charts.pie) {
      this.charts.pie.destroy();
    }

    const total = pos + neu + neg;
    const dataVals = total > 0 ? [pos, neu, neg] : [0, 0, 0];

    this.charts.pie = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Positive', 'Neutral', 'Negative'],
        datasets: [{
          data: dataVals,
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
          borderColor: 'rgba(9, 13, 22, 1)',
          borderWidth: 2,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#94a3b8',
              font: { family: 'Outfit', size: 12 }
            }
          }
        }
      }
    });
  },

  renderAcademicYearsChart(feedbacks) {
    const ctx = document.getElementById("chartAcademicYearsBar").getContext("2d");

    if (this.charts.yearsBar) {
      this.charts.yearsBar.destroy();
    }

    // Group feedbacks by Academic Years
    const datasets = {
      positive: [0, 0, 0],
      neutral: [0, 0, 0],
      negative: [0, 0, 0]
    };

    ACADEMIC_YEARS.forEach((year, idx) => {
      const yearFeedbacks = feedbacks.filter(f => f.academicYear === year);
      const total = yearFeedbacks.length;

      if (total > 0) {
        const pos = yearFeedbacks.filter(f => f.sentiment === "positive").length;
        const neu = yearFeedbacks.filter(f => f.sentiment === "neutral").length;
        const neg = yearFeedbacks.filter(f => f.sentiment === "negative").length;

        datasets.positive[idx] = Math.round((pos / total) * 100);
        datasets.neutral[idx] = Math.round((neu / total) * 100);
        datasets.negative[idx] = Math.round((neg / total) * 100);
      }
    });

    this.charts.yearsBar = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ACADEMIC_YEARS,
        datasets: [
          {
            label: 'Positive %',
            data: datasets.positive,
            backgroundColor: '#10b981'
          },
          {
            label: 'Neutral %',
            data: datasets.neutral,
            backgroundColor: '#f59e0b'
          },
          {
            label: 'Negative %',
            data: datasets.negative,
            backgroundColor: '#ef4444'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            ticks: { color: '#94a3b8', font: { family: 'Outfit' } },
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          },
          y: {
            min: 0,
            max: 100,
            ticks: { color: '#94a3b8', font: { family: 'Outfit' }, callback: value => value + '%' },
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          }
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#94a3b8', font: { family: 'Outfit' } }
          }
        }
      }
    });
  },

  renderMonthlyTrendChart(feedbacks) {
    const ctx = document.getElementById("chartMonthlyTrendBar").getContext("2d");

    if (this.charts.monthlyBar) {
      this.charts.monthlyBar.destroy();
    }

    // Filter current academic year: "2025-2026"
    const currentYearFeedbacks = feedbacks.filter(f => f.academicYear === "2025-2026");

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const datasets = {
      positive: Array(12).fill(0),
      neutral: Array(12).fill(0),
      negative: Array(12).fill(0)
    };

    months.forEach((m, idx) => {
      // Date month index matches idx (0 is Jan)
      // Note: Feedbacks generated in JavaScript Date have ISO string. Match by getUTCMonth or parse date object
      const monthlyFeedbacks = currentYearFeedbacks.filter(f => {
        const dateObj = new Date(f.date);
        // Ensure it is 2026 (for our mock current year simulation)
        return dateObj.getFullYear() === 2026 && dateObj.getMonth() === idx;
      });

      const total = monthlyFeedbacks.length;
      if (total > 0) {
        const pos = monthlyFeedbacks.filter(f => f.sentiment === "positive").length;
        const neu = monthlyFeedbacks.filter(f => f.sentiment === "neutral").length;
        const neg = monthlyFeedbacks.filter(f => f.sentiment === "negative").length;

        datasets.positive[idx] = Math.round((pos / total) * 100);
        datasets.neutral[idx] = Math.round((neu / total) * 100);
        datasets.negative[idx] = Math.round((neg / total) * 100);
      }
    });

    this.charts.monthlyBar = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [
          {
            label: 'Positive %',
            data: datasets.positive,
            backgroundColor: '#10b981'
          },
          {
            label: 'Neutral %',
            data: datasets.neutral,
            backgroundColor: '#f59e0b'
          },
          {
            label: 'Negative %',
            data: datasets.negative,
            backgroundColor: '#ef4444'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            ticks: { color: '#94a3b8', font: { family: 'Outfit' } },
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          },
          y: {
            min: 0,
            max: 100,
            ticks: { color: '#94a3b8', font: { family: 'Outfit' }, callback: value => value + '%' },
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          }
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#94a3b8', font: { family: 'Outfit' } }
          }
        }
      }
    });
  },

  // ================= SUBJECT CONFIGURATION & EDITING =================

  setupSubjectsEdit() {
    // Populate dashboard subjects list
    this.tempSubjects = [...(this.currentUser.subjects || [])];
    this.renderEditTags();
  },

  renderEditTags() {
    const container = document.getElementById("editTagsContainer");
    container.innerHTML = "";

    if (this.tempSubjects.length === 0) {
      container.innerHTML = `<span style="color: var(--text-dark); font-size: 0.85rem; padding: 0.25rem;">No subjects registered. Add subjects above.</span>`;
      return;
    }

    this.tempSubjects.forEach((sub, idx) => {
      container.innerHTML += `
        <div class="subject-tag">
          <span>${sub}</span>
          <button type="button" onclick="app.removeEditTag(${idx})"><i class="fa-solid fa-xmark"></i></button>
        </div>
      `;
    });
  },

  addSubjectInDashboard() {
    const input = document.getElementById("editSubjectInput");
    const value = input.value.trim();
    if (value) {
      if (this.tempSubjects.includes(value)) {
        this.showToast("Subject is already added.", "warning");
        return;
      }
      this.tempSubjects.push(value);
      input.value = "";
      this.renderEditTags();
    }
  },

  removeEditTag(index) {
    this.tempSubjects.splice(index, 1);
    this.renderEditTags();
  },

  saveSubjectsChanges() {
    const success = DB.updateAdminSubjects(this.currentUser.email, this.tempSubjects);
    if (success) {
      this.currentUser.subjects = [...this.tempSubjects];
      localStorage.setItem("active_user", JSON.stringify(this.currentUser));
      this.showToast("Teaching subjects saved successfully.", "success");
      this.setupSubjectsEdit();
    } else {
      this.showToast("Error updating subjects.", "error");
    }
  },

  // ================= LOGOUT =================

  logout() {
    this.currentUser = null;
    localStorage.removeItem("active_user");
    
    // Clear forms
    document.getElementById("studentLoginForm").reset();
    document.getElementById("adminLoginForm").reset();
    
    // Destroy charts
    Object.keys(this.charts).forEach(key => {
      if (this.charts[key]) this.charts[key].destroy();
    });
    this.charts = {};

    this.navigateTo("landing");
    this.showToast("Logged out successfully.", "success");
  },

  // Helper redirect to dashboard or student panels
  handlePostLoginRedirect() {
    if (this.currentUser.role === "student") {
      this.navigateTo("student-feedback");
    } else {
      this.navigateTo("admin-dashboard");
    }
  }
};

// Start application when DOM loads
window.addEventListener("DOMContentLoaded", () => {
  app.init();
});
