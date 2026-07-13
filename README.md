# HobbyFi AI Copilot - Complete Demo

A production-ready AI Copilot for the HobbyFi Vendor Portal that enables vendors to manage bookings, memberships, customers, analytics, and communities through natural language interaction.

## 🎯 Features

✅ **Natural Language Interface** - Vendors can ask questions like "What is today's revenue?" or "Extend Rahul's trial by 7 days"

✅ **Six Business Services**:
- Booking Service (search, create, cancel, list bookings)
- Membership Service (list, extend trials, renew)
- Customer Service (profiles, booking history, status management)
- Community Service (events, participants, community info)
- Analytics Service (revenue, KPIs, trends)
- Facility Service (venue management)

✅ **Intelligent Guardrails**:
- Input validation with auto-clarification
- Ambiguity resolution
- Write confirmation before data modification
- Safety checks and data integrity validation
- Undo/recovery support

✅ **Session Memory Management**:
- Temporary session context (cleared on logout)
- Persistent chat history
- Low-latency conversational interactions

✅ **Request Lifecycle Pipeline**:
1. Receive Request
2. Understand Intent & Extract Entities
3. Plan Execution & Select Business Services
4. Apply Guardrails & Validate
5. Execute Backend APIs
6. Compose Response

## 📋 Project Structure

```
hobbyfi-copilot/
├── public/
│   └── index.html              # Modern web UI
├── server/
│   ├── index.js                # Express server & API routes
│   ├── core/
│   │   ├── intentParser.js      # Intent recognition & entity extraction
│   │   ├── guardrails.js        # Safety validation layer
│   │   └── orchestrator.js      # Main workflow orchestrator
│   └── services/
│       ├── database.js          # SQLite connection
│       ├── bookingService.js    # Booking operations
│       ├── membershipService.js # Membership operations
│       ├── customerService.js   # Customer operations
│       ├── communityService.js  # Community operations
│       └── analyticsService.js  # Analytics & KPIs
├── scripts/
│   └── setup-db.js              # Database initialization & seeding
├── data/
│   └── hobbyfi.db               # SQLite database (auto-created)
├── package.json
├── .env.example
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (https://nodejs.org)
- npm (comes with Node.js)

### Installation & Setup

1. **Extract the zip file**
```bash
unzip hobbyfi-copilot.zip
cd hobbyfi-copilot
```

2. **Install dependencies**
```bash
npm install
```

3. **Initialize the database with dummy data**
```bash
npm run setup
```

Output should look like:
```
✓ Database connection established
✓ Vendor created
✓ Facility 1 created
✓ Facility 2 created
✓ Customer 1 created
✓ Customer 2 created
✓ Customer 3 created
✓ Booking 1 created
✓ Booking 2 created
✓ Membership 1 created
✓ Membership 2 created
✓ Membership 3 created
✓ Community created
✓ Community Event created
✓ Revenue data created
✓ Database seeding completed successfully!
```

4. **Start the server**
```bash
npm start
```

You should see:
```
✓ Database initialized
✓ HobbyFi AI Copilot server running on http://localhost:5000
✓ API Documentation: http://localhost:5000/api/docs
```

5. **Open the UI**
Open your browser and navigate to:
```
http://localhost:5000/public/index.html
```

## 💡 Demo Queries

Try these natural language queries in the UI:

### Revenue & Analytics
- "What is today's revenue?"
- "Show my monthly revenue"
- "Get my KPIs"

### Memberships
- "Show memberships expiring this week"
- "List all active memberships"
- "Extend Rahul's trial by 7 days"
- "Renew Priya's membership"

### Bookings
- "Book Court 1 tomorrow at 6 PM"
- "List bookings for tomorrow"
- "Show available time slots"

### Customers
- "List all customers"
- "Show Rahul's profile"
- "Get customer statistics"

### Communities
- "Show community events"
- "List upcoming events"
- "Get participants for tomorrow's event"

## 🏗️ Architecture Highlights

### Separation of Concerns
```
Vendor Request
    ↓
AI Copilot Interface (Chat)
    ↓
Conversation Context (Session Memory)
    ↓
Workflow Orchestrator (Intent Understanding & Execution)
    ↓
Business Services (Booking, Membership, Customer, etc.)
    ↓
Backend APIs (REST)
    ↓
SQLite Database
```

### Guardrail Precedence
1. **Input Validation** - Missing required parameters
2. **Ambiguity Resolution** - Low intent confidence
3. **Safety & Data Integrity** - Business logic violations
4. **Write Confirmation** - Before modifying data
5. **Recovery** - Undo capabilities for reversible operations

## 🗄️ Database Schema

### Tables Included
- `vendors` - Vendor accounts
- `facilities` - Available venues/courts
- `bookings` - Service bookings
- `customers` - Customer profiles
- `memberships` - Membership information
- `communities` - Community groups
- `community_events` - Community events
- `revenue` - Revenue tracking
- `chat_history` - Persistent chat records

### Dummy Data
The database comes pre-seeded with:
- 1 vendor (The Court Badminton Club)
- 2 facilities (Courts 1 & 2)
- 3 customers (Rahul, Priya, Arjun)
- 3 bookings (various dates/times)
- 3 memberships (active, trial, expired)
- 1 community (Badminton Enthusiasts)
- 1 community event

## 🔌 API Endpoints

### Session Management
```
POST /api/session/init
Initialize vendor session
```

### Copilot Interaction
```
POST /api/copilot/ask
Request: { message: "What is today's revenue?" }
Response: { success, response, data, requiresConfirmation }

POST /api/copilot/confirm
Request: { confirmed: true }
Response: { success, message }
```

### Data Retrieval
```
GET /api/chat/history
Get conversation history

GET /api/vendor/dashboard
Get vendor dashboard stats
```

## 🛠️ Technology Stack

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Backend | Node.js + Express | Lightweight, scalable |
| Database | SQLite | No external dependencies, demo-friendly |
| Session Memory | In-memory Map | Fast, low-latency context |
| Chat History | SQLite | Persistent storage |
| Frontend | HTML5 + CSS3 + Vanilla JS | No build step, quick UI |
| Intent Parser | Custom JS | Regex-based, extensible |
| Business Services | Modular Classes | Clean architecture |

## 📊 How It Works - Example Flow

**User Query:** "Extend Rahul's trial by 7 days"

1. **Receive Request** → Captured by chat interface
2. **Understand Intent** → Recognized as `EXTEND_MEMBERSHIP` (confidence: 0.9)
3. **Extract Entities** → name: "Rahul", days: 7
4. **Plan Execution** → Selected MembershipService
5. **Apply Guardrails**:
   - ✓ Input validation passes (name + days provided)
   - ✓ Ambiguity check passes (high confidence)
   - ✓ Safety check passes (valid trial membership)
   - ⚠️ Requires confirmation (write operation)
6. **Compose Response** → "This action will modify data. Please confirm before proceeding."
7. **User Confirms** → Extended trial date updated
8. **Final Response** → "✓ Extended Rahul's trial by 7 days. New trial end date: 2026-07-20"

## 🔐 Security Notes

For production deployment:
- Implement JWT-based vendor authentication
- Add request rate limiting
- Validate all user inputs server-side
- Use environment variables for secrets
- Add audit logging for all write operations
- Implement role-based access control
- Use HTTPS/TLS for all communications
- Add CSRF protection

## 🐛 Troubleshooting

### Port already in use
If port 5000 is in use, modify in `.env`:
```
PORT=3000
```

### Database errors
Delete the database and reinitialize:
```bash
rm -f data/hobbyfi.db
npm run setup
npm start
```

### CORS issues
Ensure the frontend is accessing `http://localhost:5000` not `http://127.0.0.1:5000`

### Queries not working
Check browser console (F12) for error messages. Verify the database was properly seeded with `npm run setup`

## 📝 Sample Conversations

### Conversation 1: Revenue Check
```
User: What is today's revenue?
Bot: Today's revenue is ₹45,320.50
```

### Conversation 2: Membership Extension
```
User: Extend Rahul's trial by 7 days
Bot: ⚠️ This action requires confirmation. Please confirm before proceeding.
User: [Confirms]
Bot: ✓ Extended Rahul's trial by 7 days. New trial end date: 2026-07-20
```

### Conversation 3: Booking Creation
```
User: Book Court 1 tomorrow at 6 PM
Bot: ⚠️ Action requires confirmation. Amount: ₹500
User: [Confirms]
Bot: ✓ Booking created for Rahul Sharma on 2026-07-14 at 18:00 (₹500)
```

## 🚀 Extending the System

### Add a New Service
1. Create `server/services/newService.js` with your business logic
2. Import in `orchestrator.js`
3. Add intent handling in `intentParser.js`
4. Implement in `orchestrator.executeBusinessService()`

### Add New Guardrails
Edit `server/core/guardrails.js` to add validation:
```javascript
if (intent === 'YOUR_INTENT') {
  // Add your guardrail logic
}
```

### Improve Intent Recognition
Enhance `server/core/intentParser.js` with:
- More sophisticated NLP (integrate spaCy or similar)
- ML-based intent classification
- Transformer models for better understanding

## 📚 Documentation

- Full Technical Report: See the uploaded PDF
- Architecture Diagram: Page 2 of the technical report
- Request Lifecycle: Page 4 of the technical report

## 🎓 Learning Outcomes

This demo illustrates:
- ✅ Modular architecture with separation of concerns
- ✅ Workflow orchestration patterns
- ✅ Guardrail-based safety systems
- ✅ Session management for conversational AI
- ✅ RESTful API design
- ✅ Database modeling for operational systems
- ✅ Intent parsing and entity extraction
- ✅ Confirmation dialogs for write operations

## 📞 Support

For questions or issues:
1. Check the README.md (this file)
2. Review the technical report PDF
3. Check browser console (F12) for errors
4. Verify database was seeded properly

## 📄 License

This is a demonstration project for educational purposes.

---

**Built with ❤️ based on the HobbyFi AI Copilot Technical Proposal**

Happy testing! 🚀
