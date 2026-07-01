# AI Programming Specification: "Student Palace" Microservice & Wix Integration



## 1. Project Overview & Context

You are programming a lightweight e-commerce extension called "Student Palace", tailor-made for university students. It integrates directly into an existing Student Portal. The user interface is a lightweight Wix Studio frontend connected via async JSON Velo fetch calls to a Node.js/Express backend hosted on Render or Vercel.



### Strategic Architecture Constraints:

1. **Static Digital Stalls:** You will NOT build an admin CRUD panel for vendors. Product arrays, stall details, names, and images are strictly asset-static. Adding/updating stalls is done directly via software deployment cycles (editing code arrays/Wix collections).

2. **E-commerce Frontend Logic:** Wix handles the standard browser cart caching, quantity increments, and total dollar calculations.

3. **Data Retrieval Optimization Strategy:** When parsing user identity, the backend must use the cached cookie payload received from the frontend as its **primary** source of student data to maximize runtime performance and avoid unnecessary database pings. It will query the shared Portal MongoDB Instance only as a **fallback** if caching keys are corrupt or missing.



---



## 2. Technical Stack Matching

* **Frontend Runtime:** Wix Studio Velo Runtime (using `wix-fetch` and browser storage/cookies).

* **Server Framework:** Node.js (Express framework).

* **Primary Database Shared Reference:** MongoDB (referencing the Portal's `students` schema via a read/write Mongoose connection).

* **Palace Single-Schema Collection:** MongoDB collection `palacetickets` (stores only a single string schema per ticket).



---



## 3. Database Architecture (Palace Schema Definition)



```javascript

const mongoose = require('mongoose');



// The ONLY schema required for the Student Palace backend database

const palaceTicketSchema = new mongoose.Schema({

  encryptedKey: { 

    type: String, 

    required: true, 

    unique: true 

  },

  createdAt: { 

    type: Date, 

    default: Date.now,

    expires: '365d' // Set a long lifecycle for ticket verification auditing

  }

});



module.exports = mongoose.model('PalaceTicket', palaceTicketSchema);



Cryptographic Security Engine (Node.js)

Implement a robust symmetrical encryption/decryption module using Node's native crypto module. This module encapsulates identity and transaction details securely within a single Base64 string payload.



const crypto = require('crypto');



// Configuration using system environment variables

const ALGORITHM = 'aes-256-cbc';

const ENCRYPTION_KEY = process.env.PALACE_SECRET_KEY; // Must be 32 bytes

const IV_LENGTH = 16; // For AES, this is always 16 bytes



function encryptTicket(payload) {

  // payload format: JSON object containing student & order details

  const textToEncrypt = JSON.stringify(payload);

  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);

  

  let encrypted = cipher.update(textToEncrypt);

  encrypted = Buffer.concat([encrypted, cipher.final()]);

  

  // Combine IV and Encrypted text together into a secure base64 string separated by a colon

  return iv.toString('base64') + ':' + encrypted.toString('base64');

}



function decryptTicket(encryptedString) {

  const textParts = encryptedString.split(':');

  const iv = Buffer.from(textParts.shift(), 'base64');

  const encryptedText = Buffer.from(textParts.join(':'), 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);

  

  let decrypted = decipher.update(encryptedText);

  decrypted = Buffer.concat([decrypted, decipher.final()]);

  

  return JSON.parse(decrypted.toString());

}



module.exports = { encryptTicket, decryptTicket };





Backend REST API Routing & Logic Execution (Node.js/Express)

Implement the following endpoints strictly conforming to the design patterns and logic parameters mapped below:



Endpoint 1: Verify Cache / Retrieve User Fallback

Route: POST /api/palace/handshake

Logic Execution:

Captures inbound nationalIdNumber sent from the Wix "Palace Button" and checks for a structural browser data cache object sent alongside it.

Primary Execution Route: If the cache payload containing the student profile is valid and populated, parse it directly into the response context to serve as the user identity data. This avoids external database round-trips.

Fallback Execution Route: If cache data is missing, corrupt, or expired, connect to the Portal's primary MongoDB collection. Run a query matching nationalIdNumber against the students model schema. Extract the necessary keys: studentNumber, computerNumber, firstName, lastName, email, and phone.

Returns the validated profile payload data back to the Wix frontend framework wrapper.

Endpoint 2: Order Generation, Encryption & Storage

Route: POST /api/palace/checkout-secure

Inbound Payload Structure:



{

  "studentNumber": "202434357",

  "computerNumber": "COMP9876",

  "nationalIdNumber": "4406056400016",

  "phoneNumber": "+26876000000",

  "productNumber": "PROD-STATIC-99,PROD-STATIC-104",

  "timestamp": "2026-06-26T11:05:00Z"

}





Logic Execution:



Validates that all required fields are present in the request body.

Aggregates the inputs into an optimized payload object mapping student metrics, product references, and temporal details.

Executes the internal encryptTicket() module utility to convert the structural transaction data into a reversible, single Base64 encrypted text string key.

Writes a new single-attribute row containing ONLY this text key into the palacetickets collection. No raw or decrypted student attributes are cloned or retained in this database ecosystem.

Returns a 200 OK JSON response containing the target confirmation identifier: { success: true, key: encryptedKey }.



Wix Studio Integration Blueprint (Velo / Frontend Snippets)

Fragment A: The Palace Handshake Hook (Attached behind Portal Button)



import { fetch } from 'wix-fetch';

import { local } from 'wix-storage';

import wixLocation from 'wix-location';



export async function onPalaceButtonClick() {

  // 1. Extract National ID and existing context from browser storage/cookies

  const nationalId = local.getItem("userNationalId");

  const fallbackCachedProfile = local.getItem("cachedStudentProfile"); 



  const backendUrl = '[https://your-palace-node-backend.render.com/api/palace/handshake](https://your-palace-node-backend.render.com/api/palace/handshake)';



  try {

    const response = await fetch(backendUrl, {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify({ 

        nationalIdNumber: nationalId,

        cacheData: fallbackCachedProfile ? JSON.parse(fallbackCachedProfile) : null

      })

    });



    const sessionData = await response.json();

    if (response.ok) {

        // Cache session tokens directly on the browser storage context for instant retrieval

        local.setItem("palaceSessionContext", JSON.stringify(sessionData));

        // Route directly to the Student Palace Home storefront page

        wixLocation.to("/student-palace-home");

    }

  } catch (err) {

      console.error("Palace integration transfer failure", err);

  }

}



Fragment B: Checkout Generator Integration (Attached behind Wix Cart Page Buy Button)



import { fetch } from 'wix-fetch';

import { local } from 'wix-storage';



// Generates the final metrics and triggers QR setup code execution

export async function processPalaceCheckout(cartItems, pricingSummary) {

  const studentContext = JSON.parse(local.getItem("palaceSessionContext"));

  

  const payload = {

    studentNumber: studentContext.studentNumber,

    computerNumber: studentContext.computerNumber,

    nationalIdNumber: studentContext.nationalIdNumber,

    phoneNumber: studentContext.phone || studentContext.phoneNumber,

    productNumber: cartItems.map(item => item.productId).join(','),

    timestamp: new Date().toISOString()

  };



  try {

    const response = await fetch('[https://your-palace-node-backend.render.com/api/palace/checkout-secure](https://your-palace-node-backend.render.com/api/palace/checkout-secure)', {

      method: 'POST',

      headers: { 'Content-Type': 'application/json' },

      body: JSON.stringify(payload)

    });



    const orderResult = await response.json();

    

    if (response.ok) {

      // Generate QR code rendering parameter using standard open APIs dynamically with the generated string key

      const qrImageSource = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(orderResult.key)}`;

      

      // UI elements update bindings targeting the dynamic checkout UI layout canvas elements

      $w("#qrCodeComponent").src = qrImageSource;

      $w("#orderNumberLabel").text = `Order Ref: PAL-${Math.floor(100000 + Math.random() * 900000)}`;

      $w("#totalLabel").text = `Total Paid: ${pricingSummary.total}`;

      $w("#discountLabel").text = `Amount Saved: ${pricingSummary.savings}`;

      

      // Show confirmation card UI natively inside Wix Studio layout viewport container frames

      $w("#confirmationGroupContainer").expand();

    }

  } catch (err) {

    console.error("Secure checkout logic pipeline exception encountered", err);

  }

}



(/*Execution Directive

Execution Directive & Extreme Logging Protocol
Architectural Compliance Requirements
Write all Node.js setup source files cleanly, ensuring architectural modularity, appropriate configuration of CORS settings between the Wix domains and the backend endpoints, and strict validation of environment variables (PALACE_SECRET_KEY, MONGO_URI).

Extreme Error Tracking & Logging Implementation Directive
You must implement a high-granularity, production-grade tracking wrapper around every database transaction, routing execution path, and cryptographic routine. Ensure the following rules are structurally compiled across the codebase:

Global Request Context Tracing:

Implement a diagnostic logging middleware that intercepts every runtime execution entry point (/api/palace/.

Explicitly log incoming timestamps, request IP addresses, headers, payload footprints (safely filtering structural authentication secret strings), and precise execution routing speeds.

Handshake Pipeline Verbose Tracing:

Inside the /api/palace/handshake controller, log whether the cache evaluation evaluated to true or false.

If cache hits successfully, print the targeted cache object properties to stdout.

If it fails back to database lookup, log an explicit warning level notice: [FALLBACK ALERT] Cache structural mismatch or miss for National ID: [ID]. Initiating primary DB fetch cluster pipeline connect..

Log any database timeouts, extraction errors, or empty query results with detailed inline trace maps (console.error(err)).

Cryptographic Validation Tracking:

Log initialization status of the native crypto cipher systems.

Explicitly wrap encryption and decryption steps inside standard try/catch statements. Catch corrupt base64 string padding exceptions, key-mismatch crashes, or invalid JSON payload parse structures.

Log code stack states immediately upon code routine exceptions.

Transactional Write Auditing:

Log exact interaction lifecycle queries before sending structural key indices to MongoDB.

On document write successes, log: [SUCCESS] Secure Palace ticket written to cluster storage. String signature key verification unique index established..

On writing error or model validation exception, emit extreme detail levels, including unique index collision blocks (Duplicate Key Error 11000) and schema parsing failures, to the terminal console stream.


could you use the .md to program the backend and relevant files. please confirm this before committing to code*/)