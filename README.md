# AURA Haute Coiffure & Luxury Wellness Sanctuary
## Premium Salon Management System & Client Booking Website

A complete, production-grade luxury Salon Management System designed with **React.js, Vite, Tailwind CSS, Lucide React, and React Router DOM**.

Pre-configured for the **Asia/Kolkata (+05:30 IST)** timezone and tailored to luxury salon standards (inspired by Park Street, Kolkata).

---

## 📦 Download Packages Included

Two ready-to-use zip archives are generated in the project root:

1. **[AURA-Salon-Frontend-SourceCode.zip](file:///C:/Users/tiyas/OneDrive/Desktop/newsalon/AURA-Salon-Frontend-SourceCode.zip)**:
   - Full React + Vite + Tailwind CSS source code (`src`, `package.json`, `vite.config.js`, `tailwind.config.js`, etc.).
2. **[AURA-Salon-Frontend-Dist.zip](file:///C:/Users/tiyas/OneDrive/Desktop/newsalon/AURA-Salon-Frontend-Dist.zip)**:
   - Optimized, production-ready static build bundle (`dist/`). Can be deployed directly to Vercel, Netlify, Cloudflare Pages, S3, or Nginx.

---

## 🎨 Luxury Theme & Design System

- **Palette**: Warm Italian Beige / Cream (`#FAF8F5`, `#F4EFE8`), Deep Charcoal (`#0E1117`, `#151922`), and Champagne Imperial Gold (`#D4AF37`, `#B89224`).
- **Typography**: Editorial Serif for headings (*Playfair Display*) paired with clean modern Sans-Serif (*Inter / Plus Jakarta Sans*).
- **Responsive Layout**: Pixel-perfect on 4K desktop, tablet, and mobile devices.
- **Micro-Interactions**: Clean card elevations, status badges, print-ready CSS for tax invoices.

---

## 🏛️ Application Architecture & Modules

### Part A: Public Customer Website

| Page | Features & Capabilities |
| :--- | :--- |
| **Home Page (`/`)** | Hero banner with luxury branding, highlights bar (12+ Stylists, 25k+ Clients, 4.95★ Google Rating), featured rituals with live prices in INR (₹), client testimonials, press mentions, and VIP reservation call-to-action. |
| **Services Menu (`/services`)** | Categorized catalog (Hair, Colour, Skin, Royal Spa, Bridal, Nail Couture) with search filtering, durations in minutes, prices, and direct "Book Service" links. |
| **5-Step Booking Engine (`/book`)** | 1. Select Ritual & Category filter<br>2. Choose Master Stylist (or "Any Available")<br>3. Select Date with dynamic real-time slot generation (calculates end time e.g., `11:00 AM - 12:30 PM (90 mins)`)<br>4. Client details (Name, WhatsApp Phone, Email, notes)<br>5. Instant Confirmation Pass with unique reference code (`AUR-2026-XXXX`). |
| **Lookbook Gallery (`/gallery`)** | Filterable portfolio (Hair transformations, bridal makeup, nail couture, salon ambience) with stylist credits and lightbox modal preview. |
| **Sanctuary Contact (`/contact`)** | Park Street Kolkata address, operating hours (10:00 AM - 09:00 PM IST), interactive Kolkata map, concierge phone, WhatsApp quick link, and electronic inquiry form. |

---

### Part B: Admin Management Console (`/admin`)

Login credentials (pre-filled):
- **Email**: `admin@aurasalon.in`
- **Password**: `salonadmin2026`

| Module | Features & Capabilities |
| :--- | :--- |
| **1. Executive Dashboard** | Real-time KPIs (Today's Bookings, Registered Guests, Today's Revenue ₹, Outstanding Dues ₹), weekly revenue bar visualization, today's schedule table with quick status updates, popular services, and staff performance leaderboard. |
| **2. Service Management** | Full CRUD for services and categories. Set prices in ₹, durations, buffer times, image URLs, and enable/disable visibility. |
| **3. Staff Management** | Staff profiles with ratings, bios, certifications, multi-select service assignments, working shift hours, break schedules, weekly day off, holiday leave dates, and individual day agenda view. |
| **4. Customer Management** | Client CRM with search and filter, VIP tiers (*Platinum VIP, Royal Bride, Gold, Silver, Member*), total visits, total spend tracking, and customer dossier with full appointment history. |
| **5. Master Appointment Schedule** | Calendar views (Day, Week, All Records), filter by stylist/service/status, status workflow (*Pending → Confirmed → Completed → Cancelled → No-Show*), reschedule modal with automated conflict revalidation, and double-booking prevention. |
| **6. Billing & POS Invoicing** | Point of Sale system: Create multi-item invoices (services + retail cosmetics), automatic 18% GST calculation (9% CGST + 9% SGST), discounts, payment recording (UPI, Card, Cash), partial and full payments, and official printable & downloadable Tax Invoice. |
| **7. Inventory & Supply Chain** | Stock management for retail cosmetics and backbar consumables, distributor supplier management, stock-in/stock-out logging, low-stock threshold alert banner, and inventory cost vs. retail realization valuation. |
| **8. Reports & Analytics** | Revenue breakdowns, service sales velocity ranking, staff commission calculator (10% on completed services), payment method mix (UPI vs Card vs Cash), and one-click Export Financials to CSV. |
| **9. System Settings** | Salon branding, address, phones, GSTIN configuration, operating hours, slot interval (15/30 mins), advance booking rules, and one-click database reset. |

---

### Part C: Scheduling Engine Logic (`schedulingEngine.js`)

The scheduling engine implements:
1. **Duration End Time Calculation**: `calculateEndTime(startTime, duration)` automatically computes end times.
2. **Individual Staff Schedules**: Verifies each stylist's daily shift hours (e.g., `10:00 - 19:00`).
3. **Break Schedules & Holidays**: Rejects slots colliding with staff lunch breaks (e.g., `13:30 - 14:30`) or scheduled leaves.
4. **Zero Overlap Guarantee**: `doIntervalsOverlap(startA, endA, startB, endB)` blocks double bookings for the same stylist while allowing simultaneous appointments across different staff members.
5. **Timezone Accuracy**: Configured for `Asia/Kolkata (+05:30)`. Excludes past times for same-day bookings.
6. **Double Validation**: Validates slot availability on selection and revalidates atomically on final booking confirmation.

---

## 🚀 Running the Project Locally

### 1. Requirements
- Node.js (v18 or higher)
- npm (v9 or higher)

### 2. Quick Start
```bash
# Navigate to the frontend directory
cd frontend

# Install dependencies (if running from source code)
npm install

# Start local development server with Hot Module Replacement
npm run dev
```

Visit **`http://localhost:5173`** in your browser.

### 3. Production Build & Preview
```bash
# Compile and optimize for production
npm run build

# Preview the built production output locally
npm run preview
```

---

## 🗂️ Project Directory Structure

```
newsalon/
├── AURA-Salon-Frontend-Dist.zip       # Production build package ready to deploy
├── AURA-Salon-Frontend-SourceCode.zip # Clean source code package for download
├── README.md                          # Full system documentation
├── backend/                           # Flask backend blueprint structure
└── frontend/                          # React + Vite application
    ├── index.html                     # HTML5 template with Google Fonts
    ├── package.json                   # Dependencies (React, Lucide, Tailwind, Axios)
    ├── vite.config.js                 # Vite bundler configuration
    ├── tailwind.config.js             # Luxury gold & charcoal color theme
    ├── postcss.config.js              # PostCSS plugins
    └── src/
        ├── main.jsx                   # Entry point with BrowserRouter & SalonProvider
        ├── App.jsx                    # Route definitions (Public & Admin)
        ├── index.css                  # Tailwind styles & print CSS
        ├── context/
        │   └── SalonContext.jsx       # State management with LocalStorage persistence
        ├── services/
        │   ├── dataStore.js           # Rich demo data (Services, Staff, Appointments, etc.)
        │   ├── schedulingEngine.js    # Time slot generation & conflict checking
        │   └── api.js                 # Axios API client with automatic fallback
        ├── components/
        │   ├── common/
        │   │   ├── Navbar.jsx         # Luxury header & mobile drawer
        │   │   └── Footer.jsx         # Luxury footer with hours & contact
        │   └── admin/
        │       ├── AdminLayout.jsx    # Sidebar, topbar, quick booking modal
        │       ├── AdminSidebar.jsx   # Collapsible sidebar with navigation items
        │       ├── AdminTopbar.jsx    # Live Kolkata clock, notifications
        │       └── InvoicePrintModal.jsx # Official printable tax invoice
        └── pages/
            ├── public/
            │   ├── HomePage.jsx       # Hero banner, featured rituals, testimonials
            │   ├── ServicesPage.jsx   # Filterable service menu
            │   ├── BookingPage.jsx    # 5-step booking wizard with slot generation
            │   ├── GalleryPage.jsx    # Lookbook portfolio & lightbox
            │   └── ContactPage.jsx    # Kolkata map & inquiry form
            └── admin/
                ├── AdminLoginPage.jsx # Admin portal authentication
                ├── AdminDashboardPage.jsx # KPIs, revenue charts, today's schedule
                ├── ServiceManagementPage.jsx # Service & category CRUD
                ├── StaffManagementPage.jsx # Staff schedules, breaks, services
                ├── CustomerManagementPage.jsx # Client CRM & booking history
                ├── AppointmentSchedulePage.jsx # Master calendar & rescheduling
                ├── BillingPaymentsPage.jsx # POS, GST calculation, payments
                ├── InventoryManagementPage.jsx # Products, low-stock alerts, valuation
                ├── ReportsPage.jsx    # Financial reports, commissions, CSV export
                └── SettingsPage.jsx   # Salon rules, GSTIN, opening hours
```
#   S a l o o n - 1  
 