# CulinaryHub Pro

A professional recipe discovery platform built with FastAPI and modern web technologies.

## 🍳 Features

- **Advanced Recipe Search**: Search by title, category, rating, cooking time, and calories
- **Beautiful UI**: Modern food-themed design with smooth animations
- **Comprehensive Filtering**: Multiple filter options for precise recipe discovery
- **Detailed Recipe Information**: Complete nutrition facts, cooking times, and descriptions
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile devices
- **Professional API**: RESTful API with comprehensive documentation

## 🚀 Quick Start

### Prerequisites

- Python 3.8+
- Virtual environment (recommended)

### Installation

1. **Clone or download the project**
   ```bash
   cd CulinaryHub-Pro
   ```

2. **Install dependencies**
   ```bash
   pip install fastapi uvicorn sqlalchemy python-multipart
   ```

3. **Start the backend server**
   ```bash
   ./start_server.cmd
   ```
   Or manually:
   ```bash
   cd backend
   python main.py
   ```

4. **Open the frontend**
   - Open `frontend/index.html` with Live Server in VS Code
   - Or simply double-click `frontend/index.html` to open in browser

## 📁 Project Structure

```
CulinaryHub-Pro/
├── backend/
│   ├── main.py              # FastAPI application
│   └── api_requests.log     # API request logs
├── frontend/
│   ├── index.html          # Main HTML file
│   ├── styles.css          # Food-themed CSS styles
│   └── script.js           # JavaScript functionality
├── database/
│   └── recipes.db          # SQLite database with recipes
├── docs/                   # Documentation folder
├── start_server.cmd        # Windows server startup script
└── README.md              # This file
```

## 🔧 API Endpoints

### Base URL: `http://localhost:8000`

- **GET /** - API status and information
- **GET /api/stats** - Application statistics
- **GET /api/categories** - Available recipe categories
- **GET /api/recipes** - Paginated recipes list
- **GET /api/recipes/search** - Advanced recipe search
- **GET /api/recipes/{id}** - Specific recipe details
- **GET /docs** - Interactive API documentation

## 🎨 Design Features

- **Food-Inspired Color Palette**: Warm oranges, reds, and browns
- **Modern Typography**: Inter and Playfair Display fonts
- **Smooth Animations**: Loading screens, hover effects, and transitions
- **Responsive Layout**: Mobile-first design approach
- **Professional UI Components**: Cards, modals, and interactive elements

## 📊 Database

The application uses SQLite with the following schema:

- **id**: Primary key
- **cuisine**: Recipe category
- **title**: Recipe name
- **rating**: User rating (1-5 stars)
- **prep_time**: Preparation time in minutes
- **cook_time**: Cooking time in minutes
- **total_time**: Total time in minutes
- **description**: Recipe description
- **nutrients**: JSON object with nutrition information
- **serves**: Number of servings

## 🔍 Search Capabilities

- **Text Search**: Search recipe titles
- **Category Filter**: Filter by cuisine type
- **Rating Filter**: Minimum rating requirements
- **Time Filter**: Maximum cooking time
- **Calorie Filter**: Maximum calorie content
- **Pagination**: Customizable results per page

## 🛠️ Development

### Backend (FastAPI)

The backend is built with FastAPI and includes:
- RESTful API design
- SQLAlchemy ORM
- Request logging middleware
- CORS support
- Comprehensive error handling

### Frontend (Vanilla JavaScript)

The frontend features:
- Modern ES6+ JavaScript
- Responsive CSS Grid and Flexbox
- CSS Custom Properties for theming
- Progressive enhancement
- Accessibility considerations

## 📝 Logging

API requests are automatically logged to `backend/api_requests.log` with:
- Request method and path
- Client IP address
- Response status code
- Processing time

## 🌟 Key Features

1. **Professional Design**: Food-themed UI with warm, appetizing colors
2. **Advanced Search**: Multiple filter options for precise results
3. **Detailed Information**: Complete recipe details with nutrition facts
4. **Performance**: Fast API responses with efficient database queries
5. **User Experience**: Smooth animations and intuitive interface

## � Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 🤝 Contributing

This is a professional recipe discovery platform. For improvements or bug reports, please ensure all changes maintain the high-quality standards of the codebase.

## 📄 License

This project is for educational and demonstration purposes.

---

**CulinaryHub Pro** - Your ultimate destination for discovering amazing recipes! 🍽️
