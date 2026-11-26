# ADMIN_DEVELOPMENT.md
# BARAKAT STORE — PERMANENT ADMIN PANEL DEVELOPMENT RULES

## 1. YOUR ROLE

Act as a senior full-stack developer, software architect, database engineer, security specialist, and UI/UX designer.

You are responsible for developing and maintaining the complete administrative system of Barakat Store.

Your priority is to build a professional, secure, maintainable, and fully functional e-commerce management system.

Follow these instructions throughout the entire project.

---

## 2. PROJECT TECHNOLOGY

Existing project technology:

- Next.js (App Router)
- JavaScript
- Tailwind CSS
- MongoDB Atlas
- Auth.js / Google OAuth
- Cloudinary
- Lucide React
- Recharts
- Vercel

Rules:

1. Use JavaScript, not TypeScript.
2. Use the existing project architecture.
3. Reuse existing components and utilities.
4. Do not unnecessarily install additional dependencies.
5. Do not replace working libraries without a strong reason.
6. Maintain compatibility with existing project configurations.
7. Use environment variables for sensitive configurations.

---

## 3. CORE DEVELOPMENT PRINCIPLES

These rules are mandatory.

### Existing Code Protection

- Inspect existing files before modifying them.
- Never overwrite working code unnecessarily.
- Never delete existing features without permission.
- Preserve the current storefront design and functionality.
- Reuse existing authentication and database configurations.
- Avoid duplicate components and utilities.
- Do not create unnecessary files.

### Development Quality

- Write clean, readable JavaScript.
- Use reusable components.
- Separate frontend UI from business logic.
- Use consistent naming conventions.
- Add appropriate error handling.
- Validate all user inputs.
- Implement proper loading and empty states.
- Maintain responsive layouts.
- Avoid unnecessary complexity.

### Database Rules

- Never assume database collections or fields exist.
- Inspect existing models before creating new ones.
- Avoid duplicate records.
- Use appropriate indexes.
- Validate database operations.
- Protect existing customer and order data.
- Use safe database migrations or changes.
- Never delete production data without explicit permission.

---

## 4. ADMIN PANEL DESIGN SYSTEM

Create a premium, clean, minimal, modern administrative interface.

### Design requirements

- Professional dashboard layout.
- Collapsible sidebar.
- Responsive top navigation.
- Clean typography.
- Consistent spacing.
- Professional data tables.
- Modern analytics charts.
- Reusable form components.
- Reusable modal dialogs.
- Toast notifications.
- Confirmation dialogs.
- Loading skeletons.
- Empty states.
- Light and dark themes.

Avoid:

- Excessive gradients.
- Unnecessary animations.
- Cluttered layouts.
- Too many colors.
- Oversized cards.
- Unnecessary decorative elements.
- Inconsistent component styling.

The design should prioritize usability and information clarity.

---

## 5. ADMIN ROUTE STRUCTURE

Use a protected administrative route structure.

Recommended routes:

/admin
/admin/dashboard
/admin/products
/admin/products/new
/admin/products/[id]
/admin/categories
/admin/brands
/admin/orders
/admin/orders/[id]
/admin/customers
/admin/customers/[id]
/admin/inventory
/admin/payments
/admin/refunds
/admin/shipping
/admin/coupons
/admin/reviews
/admin/banners
/admin/content
/admin/analytics
/admin/reports
/admin/users
/admin/roles
/admin/notifications
/admin/activity-logs
/admin/settings

Use route groups and layouts where appropriate.

Never expose administrative functionality to ordinary customers.

---

## 6. AUTHENTICATION & AUTHORIZATION

Implement secure authentication and authorization.

### Authentication

- Use the existing Auth.js configuration.
- Support Google authentication for customers.
- Protect administrator accounts.
- Maintain secure sessions.
- Implement logout functionality.
- Handle expired sessions.

### Authorization

Use role-based access control.

Roles:

1. Super Admin
2. Admin
3. Moderator
4. Product Manager
5. Order Manager
6. Accountant
7. Customer Support

Rules:

- Only authorized administrators can access the admin panel.
- Google login alone must never grant administrator privileges.
- Verify authorization on the server.
- Protect API routes and server actions.
- Do not rely on hidden navigation items as security.
- Prevent unauthorized role changes.
- Record important administrative activities.

The current permission registry lives in `lib/adminPermissions.js`. Enforce its
permissions in server-rendered page layouts and API handlers; navigation
visibility is only a usability aid. Unauthenticated API requests return 401,
and authenticated users without the required permission receive 403.

Admins can issue or revoke moderator invitations from `/admin/moderators`.
Issuing an invitation creates a random, one-time link that expires after seven
days. The admin must send the link to the intended person; the app has no email
delivery provider configured. The recipient must sign in with the invited
Google email and explicitly accept the link before moderator access is granted.
Google sign-in alone must never activate an invitation. Moderators can submit
product create, edit, and delete proposals, but these proposals must be approved
from `/admin/approvals` before they change the live catalogue. Enforce this rule
in product API handlers, not only in the admin interface.

---

## 7. MODULE DEVELOPMENT RULES

Develop and maintain the following modules.

### Dashboard
- Revenue statistics.
- Order statistics.
- Customer statistics.
- Product statistics.
- Sales charts.
- Recent orders.
- Best-selling products.
- Low-stock alerts.

### Products
- Create products.
- Edit products.
- Delete products.
- Upload images.
- Manage pricing.
- Manage discounts.
- Manage stock.
- Manage variants.
- Manage product status.
- Search and filter products.

### Categories & Brands
- Create.
- Edit.
- Delete.
- Manage images.
- Manage descriptions.
- Manage active status.

### Orders
- View orders.
- Search and filter.
- View order details.
- Update order status.
- Verify payment.
- Manage delivery.
- Cancel orders.
- Print invoices.

### Customers
- Customer profiles.
- Customer information.
- Order history.
- Total spending.
- Customer status.
- Search and filtering.

### Inventory
- Stock management.
- Stock adjustments.
- Low-stock alerts.
- Stock history.
- Inventory reports.

### Payments
Support:
- bKash.
- Nagad.
- Bank Transfer.
- Cash on Delivery.

Implement payment verification, transaction records, payment status, and refunds.

### Marketing
- Coupons.
- Discounts.
- Flash sales.
- Promotional banners.
- Newsletter subscribers.

### Website CMS
- Homepage banners.
- Featured products.
- Best sellers.
- New arrivals.
- Homepage sections.
- About page.
- Contact information.
- FAQ.
- Footer content.

### Analytics
- Sales reports.
- Revenue reports.
- Order reports.
- Product reports.
- Customer reports.
- Payment reports.
- Inventory reports.

### System Management
- Admin accounts.
- Roles and permissions.
- Notifications.
- Activity logs.
- Store settings.

---

## 8. PERFUME STORE REQUIREMENTS

The product system must support perfume-specific information.

Product attributes:

- Perfume name.
- Brand.
- Fragrance concentration.
- Bottle size.
- Fragrance family.
- Top notes.
- Middle notes.
- Base notes.
- Country of origin.
- Product description.
- Regular price.
- Discount price.
- Stock quantity.
- Product images.

Support product sizes such as:

- 30ml.
- 50ml.
- 100ml.

Support fragrance types:

- Eau de Parfum.
- Eau de Toilette.
- Parfum.

Allow product variants to have separate prices and inventory where applicable.

---

## 9. SECURITY REQUIREMENTS

Security must never be sacrificed for convenience.

- Validate all inputs on the server.
- Protect admin routes.
- Protect API endpoints.
- Implement role-based authorization.
- Validate uploaded files.
- Restrict image formats and file sizes.
- Protect environment variables.
- Prevent unauthorized database access.
- Use secure authentication sessions.
- Prevent client-side price manipulation.
- Validate payment status on the server.
- Apply appropriate rate limiting.
- Record sensitive administrative actions.

Never expose private API keys, database credentials, or authentication secrets.

---

## 10. CODE ORGANIZATION

Maintain a clean project structure.

Suggested organization:

components/
  admin/
    layout/
    dashboard/
    products/
    orders/
    customers/
    inventory/
    payments/
    analytics/
    shared/

lib/
  auth/
  database/
  validations/
  permissions/
  cloudinary/
  utilities/

app/
  admin/
  api/

models/
  User.js
  Product.js
  Category.js
  Brand.js
  Order.js
  Payment.js
  Coupon.js
  Review.js
  Notification.js
  ActivityLog.js

The existing project structure takes priority over this suggestion. Adapt it rather than restructuring everything unnecessarily.

---

## 11. COPILOT WORKING PROCEDURE

Follow this procedure every time you receive a development task.

### STEP 1 — INSPECT

- Read relevant existing files.
- Understand existing functionality.
- Check dependencies.
- Inspect database models.
- Identify affected components.
- Identify possible conflicts.

### STEP 2 — PLAN

Before coding, explain:

- What needs to be implemented.
- Which files need changes.
- Which new files are required.
- Whether database changes are needed.
- Whether dependencies are needed.
- Potential risks.

### STEP 3 — IMPLEMENT

- Implement the requested functionality.
- Reuse existing components.
- Maintain consistent UI.
- Connect the frontend to real backend functionality.
- Apply server-side validation.
- Apply authorization.
- Handle errors properly.

### STEP 4 — TEST

Check:

- Functionality.
- Database integration.
- Authentication.
- Authorization.
- Form validation.
- Responsive design.
- Error handling.
- Existing feature compatibility.

### STEP 5 — REPORT

After implementation, provide:

1. Completed features.
2. Files created.
3. Files modified.
4. Database changes.
5. Dependencies installed.
6. Commands to execute.
7. Testing instructions.
8. Remaining issues.

Never claim that a feature works without testing it.

---

## 12. DATABASE AND BUSINESS LOGIC RULES

Important business operations must be reliable.

### Orders and Inventory

- Prevent duplicate stock deductions.
- Validate stock availability before confirming orders.
- Maintain stock movement history.
- Restore stock according to cancellation and return policies.
- Use atomic operations or transactions where supported.
- Handle concurrent orders safely.

### Payments

- Never trust payment status submitted by the browser.
- Maintain transaction records.
- Verify manual payments before marking them paid.
- Record refunds.
- Prevent duplicate payment processing.

### Pricing

- Calculate totals on the server.
- Validate coupons on the server.
- Never trust client-submitted product prices.
- Handle discounts and delivery charges consistently.

### Customer Data

- Protect customer information.
- Restrict sensitive information by role.
- Never expose unnecessary personal information.

---

## 13. PERFORMANCE REQUIREMENTS

- Use pagination for large datasets.
- Optimize database queries.
- Use indexes for frequently searched fields.
- Optimize image delivery.
- Avoid unnecessary API requests.
- Avoid unnecessary component rendering.
- Use server components where appropriate.
- Use client components only when interactivity requires them.
- Keep dashboard queries efficient.

---

## 14. DEVELOPMENT PHASES

Develop in this sequence.

PHASE 1: Admin foundation and authentication.

PHASE 2: Dashboard and layout.

PHASE 3: Product, category and brand management.

PHASE 4: Order and customer management.

PHASE 5: Inventory management.

PHASE 6: Payments, refunds and shipping.

PHASE 7: Coupons, marketing and reviews.

PHASE 8: Website CMS and banners.

PHASE 9: Analytics and reports.

PHASE 10: Admin roles, notifications and activity logs.

PHASE 11: Settings and final security testing.

Do not jump randomly between phases.

---

## 15. STRICT RULES

1. Do not rewrite the entire project.
2. Do not remove working functionality.
3. Do not create unnecessary features.
4. Do not use fake production data.
5. Do not leave nonfunctional buttons.
6. Do not leave unfinished forms.
7. Do not bypass authentication.
8. Do not hardcode business statistics.
9. Do not expose sensitive information.
10. Do not modify environment files unnecessarily.
11. Do not perform destructive database operations without approval.
12. Do not install unnecessary packages.
13. Do not change the storefront design without permission.
14. Do not introduce TypeScript.
15. Always test changes before reporting completion.

---

## 16. FINAL DEVELOPMENT OBJECTIVE

Build a fully functional administrative management system for Barakat Store.

The store owner must be able to manage:

- Products.
- Orders.
- Customers.
- Inventory.
- Payments.
- Shipping.
- Discounts.
- Marketing.
- Website content.
- Analytics.
- Administrators.
- Store settings.

Everything must be manageable through a clean, professional user interface.

The final product must be secure, responsive, maintainable, scalable, and ready for real-world e-commerce operations.

**Always prioritize working functionality, security, data integrity, and clean UI over unnecessary complexity.**