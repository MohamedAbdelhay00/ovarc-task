Bookstore Management System

Quick Start

npm install
npm run dev


Open in your browser: http://localhost:5173

Login with: admin@bookstore.com
 / admin123

Setup & Mock Server

Use the mock server:

# in one terminal
npm run mock-server

# in another terminal
npm run dev


Then in .env:

VITE_USE_MOCK_SERVER=true
VITE_API_BASE_URL=http://localhost:3001


If you don’t run the mock server (default), the app uses static JSON files and no backend is needed.

Authentication (for full access)

- Use credentials: admin@bookstore.com / admin123 or user@bookstore.com / user123

- Sign-in enables add/edit/delete permissions

- Without login, you only have view access

** Features **

- View, add, edit, delete books from store inventory

- Sort and search books

- Inline price editing

- Modal to add new books

- Mock API server with CRUD & auth

** Notes / Limitations **

If mock server is not running, data changes are lost on refresh.