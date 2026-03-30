# Alreem Abaya - Elegant Abaya Platform

This platform connects customers with talented abaya designers, offering unique collections and custom orders.

## Getting Started

To run the application, you need to start both the frontend and backend servers.

### Prerequisites

- Node.js installed
- MySQL database configured (see `schema.sql`)

### Running the Backend

1. Navigate to the backend directory:
   ```bash
   cd Backend/alreem-backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file with your database credentials (refer to `server.js` for required variables).
4. Start the backend server:
   ```bash
   npm start
   ```
   The backend server will run on [http://localhost:5000](http://localhost:5000).

### Running the Frontend

1. Navigate to the frontend directory:
   ```bash
   cd Frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend server:
   ```bash
   node server.js
   ```
   The frontend server will run on [http://localhost:3000](http://localhost:3000).

## Usage

Access the application through the frontend server at [http://localhost:3000](http://localhost:3000). **Do not** open the HTML files directly from the file system, as this will cause CORS and protocol issues with the API calls.
