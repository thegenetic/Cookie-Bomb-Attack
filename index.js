const express = require('express');
const cookieParser = require('cookie-parser');

const app = express();
app.use(cookieParser());
app.use(express.static('public'));

const MAX_COOKIE_SIZE = 6000;

// Middleware to check cookie size
app.use((req, res, next) => {
    const cookies = Object.entries(req.cookies).map(([name, value]) => `${name}=${value}`).join('; ');
    const cookieSize = Buffer.byteLength(cookies, 'utf8');

    if (cookieSize > MAX_COOKIE_SIZE) {
        return res.status(431).send('431: Request Header Fields Too Large: Cookies exceed the maximum size limit.');
    }
    next();
});

// Vulnerable tracking endpoint - copies tracking params to cookies (NO LENGTH CHECKS!)
app.get('/track', (req, res) => {
  const trackingParams = ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'dclid'];
  
  trackingParams.forEach(param => {
    if (req.query[param]) {
        
      res.cookie(param, req.query[param], { 
        httpOnly: true, 
        maxAge: 30* 24 * 60 * 60 * 1000 // 30 days - persistance DOS timeline (if cookies not cleared)
      });
    }
  });
  
  res.redirect('/');
});

// FIXED tracking endpoint - limits cookie sizes to prevent bloat
// Route to handle tracking parameters and set cookies
// app.get('/track', (req, res) => {
//     const trackingParams = ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
//     const MAX_COOKIE_VALUE = 200;
//     trackingParams.forEach(param => {
//         if (req.query[param]) {
//             let value = req.query[param];
//             const safeValue = value.length > MAX_COOKIE_VALUE ? value.substring(0, MAX_COOKIE_VALUE) : value;           
//             res.cookie(param, safeValue, { 
//                 maxAge: 24 * 60 * 60 * 1000, 
//                 httpOnly: true 
//             });
//         }
//     });

//     res.redirect('/');
// });


// Home route
app.get('/', (req, res) => {
    const cookies = Object.entries(req.cookies).map(([name, value]) => `${name}: ${value}`).join('; ')
    const cookieSize = Buffer.byteLength(cookies, 'utf8');

    res.send(`Welcome to the home page. Tracking cookies have been set if parameters were provided. Total cookie size: ${cookieSize.toLocaleString()} bytes.`);
});

app.listen(3000, () => {
    console.log('Server is running on http://localhost:3000');
});
