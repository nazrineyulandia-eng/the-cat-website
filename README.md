# Random Cat Generator

A tiny static website that shows a random cat image and a cat fact.

APIs used:
- https://api.thecatapi.com/v1/images/search (image)
- https://catfact.ninja/fact (fact)

Files:
- `index.html` — main page
- `styles.css` — styles
- `script.js` — logic to fetch image and fact

How to run locally:

1. Start a simple static server in the project directory (Python 3 is required):

```bash
cd /home/azizah/Project/test
python3 -m http.server 8000
```

2. Open http://localhost:8000 in your browser.

Notes:
- These APIs are public and allow cross-origin requests. If you need an API key or higher rate limits, sign up at https://thecatapi.com.
- If you prefer, you can just open `index.html` directly in your browser, but some browsers restrict cross-origin fetches from file://.
