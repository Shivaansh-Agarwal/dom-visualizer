export interface Example {
  name: string;
  description: string;
  html: string;
  css: string;
}

export const examples: Example[] = [
  {
    name: 'Basic Page',
    description: 'Simple page with headings and paragraphs',
    html: `<html>
<head>
  <title>My Page</title>
</head>
<body>
  <h1>Hello World</h1>
  <p>This is a paragraph.</p>
  <p>Another paragraph here.</p>
</body>
</html>`,
    css: `h1 {
  color: blue;
  font-size: 24px;
}
p {
  color: gray;
  line-height: 1.5;
}`,
  },
  {
    name: 'Nested Layout',
    description: 'Divs with classes and nesting',
    html: `<div class="container">
  <header class="top-bar">
    <h1 class="logo">Site</h1>
    <nav>
      <a href="/">Home</a>
      <a href="/about">About</a>
    </nav>
  </header>
  <main class="content">
    <p>Welcome to our site!</p>
  </main>
</div>`,
    css: `.container {
  max-width: 960px;
  margin: 0 auto;
}
.top-bar {
  display: flex;
  background: #333;
  color: white;
  padding: 10px;
}
.logo {
  font-size: 20px;
  font-weight: bold;
}
.content {
  padding: 20px;
}
a {
  color: lightblue;
  margin-left: 10px;
}`,
  },
  {
    name: 'Display None vs Hidden',
    description: 'Shows how display:none removes from render tree',
    html: `<div class="wrapper">
  <div class="visible-box">
    <p>I am visible</p>
  </div>
  <div class="hidden-box">
    <p>I have display: none</p>
  </div>
  <div class="invisible-box">
    <p>I have visibility: hidden</p>
  </div>
</div>`,
    css: `.wrapper {
  padding: 10px;
}
.visible-box {
  background: green;
  color: white;
  padding: 8px;
}
.hidden-box {
  display: none;
  background: red;
}
.invisible-box {
  visibility: hidden;
  background: blue;
  color: white;
  padding: 8px;
}`,
  },
  {
    name: 'Specificity Battle',
    description: 'CSS specificity determines which styles win',
    html: `<div id="main" class="container">
  <p class="intro special">
    Which color wins?
  </p>
  <p class="intro">
    I am just intro
  </p>
</div>`,
    css: `p {
  color: black;
  font-size: 14px;
}
.intro {
  color: blue;
  font-size: 16px;
}
.special {
  color: green;
}
#main .intro {
  color: red;
}
#main p.special {
  color: purple;
  font-weight: bold;
}`,
  },
  {
    name: 'Head vs Body',
    description: 'Shows how <head> elements are excluded from render tree',
    html: `<html>
<head>
  <meta charset="utf-8">
  <title>Page Title</title>
  <link rel="stylesheet" href="style.css">
  <script src="app.js"></script>
</head>
<body>
  <h1>Only body renders</h1>
  <p>Head elements are excluded!</p>
  <!-- This comment is also excluded -->
</body>
</html>`,
    css: `body {
  font-family: sans-serif;
  margin: 20px;
}
h1 {
  color: darkblue;
}
p {
  color: #555;
}`,
  },
];
