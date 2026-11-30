<div align="center">
  <h1>ApnaCart</h1>
  <p>
    An open-source multi-vendor e-commerce platform built with Next.js and Tailwind CSS.
  </p>
  <p>
    Maintainer: Devang kilji · Project created: 30 January 2026 · Copyright 2026
  </p>
</div>

---

## 📖 Table of Contents

- [✨ Features](#-features)
- [🛠️ Tech Stack](#-tech-stack)
- [🚀 Getting Started](#-getting-started)
- [🤝 Contributing](#-contributing)
- [📜 License](#-license)

---

## Features

- **Multi-Vendor Architecture:** Allows multiple vendors to register, manage their own products, and sell on a single platform.
- **Customer-Facing Storefront:** A beautiful and responsive user interface for customers to browse and purchase products.
- **Vendor Dashboards:** Dedicated dashboards for vendors to manage products, view sales analytics, and track orders.
- **Admin Panel:** A comprehensive dashboard for platform administrators to oversee vendors, products, and commissions.

## 🛠️ Tech Stack <a name="-tech-stack"></a>

- **Framework:** Next.js
- **Styling:** Tailwind CSS
- **UI Components:** Lucide React for icons
- **State Management:** Redux Toolkit

## 🚀 Getting Started <a name="-getting-started"></a>

First, install the dependencies. We recommend using `npm` for this project.

```bash
npm install
```

Then, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Google login

Create a Google OAuth web client and add this authorized redirect URI:

```text
http://localhost:3000/api/auth/callback/google
```

Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_URL`, and `NEXTAUTH_SECRET` to the root `.env` file. Keep the client secret private. The login page uses Google sign-in, and checkout and order pages require an authenticated session.

Customer addresses and Cash on Delivery orders are saved in MySQL. Orders are created using current database prices and require an address owned by the signed-in customer. Stripe checkout is unavailable until Stripe credentials and payment handling are configured.

### Admin access

Set `ADMIN_EMAIL` in the root `.env` to the email address of the Google account that should manage the site. Sign in with that exact Google account, then open `/admin`. Admin access is checked on the server for both the admin pages' data and update APIs. The panel includes dashboard totals, store approvals and activation, and coupon management.

To add a product, open **Products** in the admin sidebar, choose an approved and active store, enter its details and prices, select a category, and upload 1 to 4 JPEG, PNG, or WebP images (up to 5 MB each). Use **Edit** beside a product to update its details; selecting replacement images is optional. Product records are saved to MySQL; local uploads are stored in `public/uploads/products`. Use persistent object storage for product images when deploying to a serverless host.

You can start editing the page by modifying `app/(public)/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Outfit](https://vercel.com/font), a new font family for Vercel.

---

## 🤝 Contributing <a name="-contributing"></a>

We welcome contributions! Please see our [CONTRIBUTING.md](./CONTRIBUTING.md) for more details on how to get started.

---

## 📜 License <a name="-license"></a>

This project is licensed under the MIT License. See the [LICENSE.md](./LICENSE.md) file for details.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!
