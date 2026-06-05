// mockData.js - Initial Seeding & Database Layer for LocalStorage

const DEPARTMENTS = [
  "Computer Science & Engineering",
  "Information Technology",
  "Electronics & Communication Engineering",
  "Electrical & Electronics Engineering",
  "Mechanical Engineering"
];

const ACADEMIC_YEARS = ["2023-2024", "2024-2025", "2025-2026"];

// Seed Admin Users
const SEED_ADMINS = [];

// Seed Mock Feedbacks for Graphs
const SEED_FEEDBACKS = [];

// DB Initializer
const DB = {
  init() {
    const existingAdmins = localStorage.getItem("admin_users");
    const existingFeedbacks = localStorage.getItem("feedbacks");

    const hasMockAdmins = existingAdmins && existingAdmins.includes("Dr. Alok Verma");
    const hasMockFeedbacks = existingFeedbacks && existingFeedbacks.includes("fb_mock_1");

    if (!existingAdmins || hasMockAdmins) {
      localStorage.setItem("admin_users", JSON.stringify(SEED_ADMINS));
    }
    if (!existingFeedbacks || hasMockFeedbacks) {
      localStorage.setItem("feedbacks", JSON.stringify(SEED_FEEDBACKS));
    }
  },

  getAdmins() {
    return JSON.parse(localStorage.getItem("admin_users") || "[]");
  },

  saveAdmins(admins) {
    localStorage.setItem("admin_users", JSON.stringify(admins));
  },

  getFeedbacks() {
    return JSON.parse(localStorage.getItem("feedbacks") || "[]");
  },

  saveFeedbacks(feedbacks) {
    localStorage.setItem("feedbacks", JSON.stringify(feedbacks));
  },

  addFeedback(feedback) {
    const feedbacks = this.getFeedbacks();
    feedbacks.unshift(feedback); // Add new feedback to the top
    this.saveFeedbacks(feedbacks);
  },

  addAdmin(admin) {
    const admins = this.getAdmins();
    admins.push(admin);
    this.saveAdmins(admins);
  },

  updateAdminSubjects(email, subjects) {
    const admins = this.getAdmins();
    const index = admins.findIndex(a => a.email === email);
    if (index !== -1) {
      admins[index].subjects = subjects;
      this.saveAdmins(admins);
      return true;
    }
    return false;
  },

  resetAdminPassword(email, newPassword) {
    const admins = this.getAdmins();
    const index = admins.findIndex(a => a.email === email);
    if (index !== -1) {
      admins[index].password = newPassword;
      this.saveAdmins(admins);
      return true;
    }
    return false;
  }
};

// Initialize DB immediately
DB.init();
