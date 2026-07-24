<<<<<<< HEAD
# sample-request-proto
=======
# Sample Tracking App

A Next.js TypeScript React application for managing sample requests with tracking and status monitoring.

## Features

- **Public Tracking (Homepage)**: Overview of all sample requests with summary statistics by status, brand, and sample room
- **My Requests**: Detailed view of individual requests with full information and status tracking
- **New Request**: Comprehensive form for submitting new sample requests
- **Sidebar Navigation**: Easy navigation between pages
- **Responsive Design**: Built with Tailwind CSS for modern, responsive UI

## Project Structure

```
sample-tracking-app/
├── app/
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Public Tracking (homepage)
│   ├── globals.css          # Global styles
│   ├── my-requests/
│   │   └── page.tsx         # My Requests page
│   └── new-request/
│       └── page.tsx         # New Request form page
├── components/
│   ├── Layout.tsx           # Main layout wrapper
│   ├── Sidebar.tsx          # Navigation sidebar
│   ├── Header.tsx           # Page header
│   ├── SummaryCard.tsx      # Summary statistics card
│   └── RequestsTable.tsx    # Requests table component
├── lib/
│   ├── types.ts             # TypeScript type definitions
│   ├── utils.ts             # Utility functions
│   └── data.ts              # Sample data and constants
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
└── next.config.js
```

## Installation

1. Navigate to the project directory:
```bash
cd sample-tracking-app
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Building for Production

```bash
npm run build
npm start
```

## Pages

### Public Tracking (/)
- Dashboard view of all sample requests
- Summary cards showing distribution by status, brand, and sample room
- Filterable table with status and merchandiser filters
- Responsive pie charts for visual representation

### My Requests (/my-requests)
- List of all requests
- Click to view detailed request information
- Displays request status, timeline, and materials information

### New Request (/new-request)
- Multi-section form for creating new requests
- Auto-generates codes based on construction type and category
- Color matrix management with dynamic rows
- File upload capability
- Draft save functionality

## Technologies Used

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **React Hooks** - State management

## Navigation

The sidebar provides navigation between:
- **Public Tracking** - Main dashboard
- **My Requests** - Request details and tracking

The header includes a **New Request** button to create new sample requests.

## Sample Data

The application comes with sample data for 9 different sample requests from various brands including VUORI, DESCENTE, COTOPAXI, and others. All data is stored in `lib/data.ts` and can be modified as needed.

## License

MIT
>>>>>>> c8a12da (First commit)
