# HobbyFi AI Copilot - Setup Instructions

## ⚡ 5-Minute Quick Start

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Initialize Database
```bash
npm run setup
```

Expected output:
```
✓ Database connection established
✓ Vendor created
✓ All tables created successfully
✓ Database seeding completed successfully!
```

### Step 3: Start Server
```bash
npm start
```

Expected output:
```
✓ Database initialized
✓ HobbyFi AI Copilot server running on http://localhost:5000
```

### Step 4: Access the UI
Open your browser:
```
http://localhost:5000/public/index.html
```

## ✅ Verify Everything Works

1. **Check Server Health**
   ```bash
   curl http://localhost:5000/api/health
   ```
   Should return: `{"status":"ok","timestamp":"..."}`

2. **Try a Query in the UI**
   - Type: "What is today's revenue?"
   - Should see response: "Today's revenue is ₹45,320.50"

3. **Try a Write Operation**
   - Type: "Extend Rahul's trial by 7 days"
   - Should show confirmation dialog
   - Click Confirm to execute

## 🛠️ Environment Setup

### macOS/Linux
```bash
# Clone/extract the project
cd hobbyfi-copilot

# Install Node.js if not already installed
# Using Homebrew: brew install node

# Install dependencies
npm install

# Setup database
npm run setup

# Start the server
npm start
```

### Windows
```bash
# Clone/extract the project
cd hobbyfi-copilot

# Install Node.js from https://nodejs.org

# Install dependencies
npm install

# Setup database
npm run setup

# Start the server
npm start
```

## 📝 Configuration

### Custom Port
Create `.env` file:
```
PORT=3000
NODE_ENV=development
```

Then start: `npm start`

### Database Location
The SQLite database is stored at: `./data/hobbyfi.db`

To reset the database:
```bash
rm -f data/hobbyfi.db
npm run setup
```

## 🧪 Test Cases

### Test 1: Revenue Query (Read Operation)
```
Query: "What is today's revenue?"
Expected: "Today's revenue is ₹45,320.50"
Type: Read (no confirmation needed)
```

### Test 2: Membership Extension (Write Operation)
```
Query: "Extend Rahul's trial by 7 days"
Expected: Confirmation dialog appears
Type: Write (requires confirmation)
After confirmation: "✓ Extended Rahul's trial by 7 days..."
```

### Test 3: Booking Creation (Write Operation)
```
Query: "Book Court 1 tomorrow at 6 PM"
Expected: Confirmation dialog with booking details
Type: Write (requires confirmation)
After confirmation: "✓ Booking created for..."
```

### Test 4: Customer Lookup (Read Operation)
```
Query: "List all customers"
Expected: Shows list of 3 customers (Rahul, Priya, Arjun)
Type: Read
```

### Test 5: Ambiguous Query (Clarification Required)
```
Query: "Extend trial"
Expected: "Missing customer name. Please specify which member to update."
Type: Error (needs clarification)
```

## 📊 Sample Dummy Data

The database includes:

### Vendor
- **Name**: The Court Badminton Club
- **Email**: admin@thecourtbc.com
- **Services**: Play, Pass, Community

### Customers
1. Rahul Sharma (active)
2. Priya Patel (active)
3. Arjun Kumar (inactive)

### Facilities
1. Court 1 - Premium (₹500/hour)
2. Court 2 - Standard (₹400/hour)

### Memberships
1. Rahul - Premium Monthly (active)
2. Priya - Basic Trial (trial - expires in 7 days)
3. Arjun - Premium Monthly (expired)

### Bookings
- Court 1 tomorrow at 6 PM (Rahul)
- Court 2 tomorrow at 7 PM (Priya)

### Revenue
- Today's total: ₹45,320.50

## 🎯 Key Features to Test

### ✅ Natural Language Understanding
- Queries are parsed to understand intent
- Entities (names, dates, times) are extracted automatically

### ✅ Guardrails in Action
- **Input Validation**: "Extend trial" → asks for customer name
- **Write Confirmation**: "Extend Rahul's trial" → shows confirmation
- **Safety Checks**: Business logic validation before execution
- **Clarification**: Ambiguous queries prompt for details

### ✅ Business Services
- **Booking Service**: Create, list, check availability
- **Membership Service**: Extend trials, renew, list expiring
- **Customer Service**: Profiles, history, status
- **Community Service**: Events, participants
- **Analytics Service**: Revenue, KPIs, statistics
- **Facility Service**: Venue management

### ✅ Session Management
- Chat history is maintained during session
- Vendor info is loaded automatically
- Dashboard stats update in real-time

## 🐛 Troubleshooting

### Issue: "Cannot find module 'sqlite3'"
**Solution:**
```bash
npm install sqlite3
```

### Issue: "Port 5000 already in use"
**Solution:**
Create `.env` file:
```
PORT=3001
```

### Issue: Database file not found
**Solution:**
```bash
npm run setup
```

### Issue: Frontend won't load
**Solution:**
- Make sure server is running (npm start)
- Check URL is exactly: `http://localhost:5000/public/index.html`
- Clear browser cache (Ctrl+Shift+Delete)

### Issue: Queries return "Operation not implemented"
**Solution:**
- Make sure database was seeded: `npm run setup`
- Check the intent parser recognizes your query
- Try exact phrasing: "What is today's revenue?"

## 📈 Performance Tips

1. **Faster Load Times**
   - Database queries use indexed fields
   - Session memory keeps recent context
   - Chat history persisted separately

2. **Scaling Considerations**
   - Replace SQLite with PostgreSQL for production
   - Add Redis for session management
   - Implement connection pooling
   - Add database indexes for frequently queried fields

## 🔒 Security for Production

Before deploying to production:

1. **Authentication**
   ```javascript
   // Add JWT verification
   const token = req.headers.authorization?.split(' ')[1];
   const vendor = verifyJWT(token);
   ```

2. **Input Validation**
   ```javascript
   // Validate all user inputs
   const sanitized = validator.escape(userInput);
   ```

3. **Rate Limiting**
   ```javascript
   const rateLimit = require('express-rate-limit');
   const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
   app.use('/api/', limiter);
   ```

4. **Audit Logging**
   ```javascript
   // Log all write operations
   console.log(`[AUDIT] ${vendor} executed ${intent} at ${timestamp}`);
   ```

## 📚 Next Steps

After verifying the demo works:

1. **Explore the Code**
   - Read `server/core/orchestrator.js` for main logic
   - Check `server/services/` for business logic
   - Review `server/core/guardrails.js` for validation

2. **Extend Functionality**
   - Add new business services
   - Implement more intents in `intentParser.js`
   - Add custom guardrails

3. **Integration**
   - Connect to real backend APIs
   - Replace SQLite with production database
   - Implement proper authentication

4. **AI Enhancement**
   - Integrate OpenAI GPT for better NLU
   - Add transformer models for intent classification
   - Implement few-shot learning for new intents

## 📞 Support

1. **Check the logs**
   ```bash
   # Terminal output shows all errors
   npm start  # Watch for error messages
   ```

2. **Browser console**
   ```javascript
   // Press F12 → Console tab
   // Look for red error messages
   ```

3. **API testing**
   ```bash
   curl -X POST http://localhost:5000/api/copilot/ask \
     -H "Content-Type: application/json" \
     -d '{"message":"What is today'"'"'s revenue?"}'
   ```

## ✨ You're All Set!

The HobbyFi AI Copilot is now running and ready to test. Start by asking natural language queries about your business operations.

**Example Queries to Try:**
- "What is today's revenue?"
- "Show memberships expiring this week"
- "Extend Rahul's trial by 7 days"
- "Book Court 1 tomorrow at 6 PM"
- "List all customers"
- "Get my KPIs"

Happy testing! 🚀
