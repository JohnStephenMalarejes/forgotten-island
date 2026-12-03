-- ============================================================================
-- THE FORGOTTEN FOREST — Initial Seed Data
-- ============================================================================
-- Seeds:
--   1. All 8 chapters (Prologue + Chapters 1-6 + Final Chapter)
--   2. Prologue & Chapter 1 enemies, mini-boss, and final boss
--   3. Prologue tutorial questions + 32 Chapter 1 HTML & CSS questions
--      covering all 5 question types and all 20 HTML/CSS topics
-- ============================================================================

-- 1. CHAPTERS
INSERT INTO public.chapters (chapter_number, title, description, programming_language, map_asset, is_active)
VALUES
    (0, 'Prologue: The Awakening', 'Discover ELARION_CORE.exe inside the Ancient Computer Room and awaken as the Code Seeker.', 'Core Mechanics', 'assets/maps/prologue-room.json', TRUE),
    (1, 'Chapter 1: The Structure of the World', 'Restore The Forgotten Forest by recovering the lost HTML structure and CSS styles from AETHER''s corruption.', 'HTML & CSS', 'assets/maps/chapter-1-forest.json', TRUE),
    (2, 'Chapter 2: The Engine of Creation', 'Journey into The Dynamic Kingdom to rebuild server logic and responsive layouts with PHP and Bootstrap.', 'PHP & Bootstrap', 'assets/maps/chapter-2-kingdom.json', FALSE),
    (3, 'Chapter 3: The Kingdom of Objects', 'Enter The Ancient Architecture and master classes, inheritance, and polymorphism in PHP OOP.', 'PHP OOP', 'assets/maps/chapter-3-architecture.json', FALSE),
    (4, 'Chapter 4: The Laravel Empire', 'Navigate The Laravel Empire through MVC routes, controllers, Eloquent models, and middleware.', 'Laravel', 'assets/maps/chapter-4-laravel.json', FALSE),
    (5, 'Chapter 5: The Realm of JavaScript', 'Bring interactivity back to The Interactive Realm by conquering the DOM, events, promises, and async code.', 'JavaScript', 'assets/maps/chapter-5-js.json', FALSE),
    (6, 'Chapter 6: The Database Abyss', 'Descend into The Database Abyss to repair broken schemas, SQL queries, joins, and relational keys.', 'MySQL', 'assets/maps/chapter-6-mysql.json', FALSE),
    (7, 'Final Chapter: The Source of Corruption', 'Confront AETHER inside The Core of Elarion using every programming discipline learned across the Digital Kingdom.', 'Full Stack Combined', 'assets/maps/final-core.json', FALSE)
ON CONFLICT (chapter_number) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    programming_language = EXCLUDED.programming_language,
    map_asset = EXCLUDED.map_asset,
    is_active = EXCLUDED.is_active;

-- 2. ENEMY DEFINITIONS (Prologue & Chapter 1)
WITH ch0 AS (SELECT id FROM public.chapters WHERE chapter_number = 0),
     ch1 AS (SELECT id FROM public.chapters WHERE chapter_number = 1)
INSERT INTO public.enemy_definitions (chapter_id, name, description, hp, damage, sprite_path, enemy_type)
VALUES
    ((SELECT id FROM ch0), 'Corrupted Fragment', 'A flickering spark of broken code guarding the portal out of ELARION_CORE.exe.', 40, 10, 'assets/enemies/missing-tag.png', 'tutorial'),
    ((SELECT id FROM ch1), 'Missing Tag', 'A jagged void born from an unclosed HTML element. Drains structural integrity.', 60, 12, 'assets/enemies/missing-tag.png', 'normal'),
    ((SELECT id FROM ch1), 'Broken Element', 'A malformed DOM node with scrambled attributes wandering the forest canopy.', 70, 14, 'assets/enemies/broken-element.png', 'normal'),
    ((SELECT id FROM ch1), 'CSS Glitch', 'A shimmering prism of conflicting selectors and broken color hex values.', 80, 15, 'assets/enemies/css-glitch.png', 'normal'),
    ((SELECT id FROM ch1), 'Layout Phantom', 'A ghostly figure whose padding, margins, and floats warp nearby ground.', 90, 16, 'assets/enemies/layout-phantom.png', 'normal'),
    ((SELECT id FROM ch1), 'The Layout Destroyer', 'Mini-Boss of the Shattered Bridge. Crushes travelers beneath overflowing boxes and broken flex containers.', 180, 20, 'assets/bosses/layout-destroyer.png', 'mini_boss'),
    ((SELECT id FROM ch1), 'THE BROKEN ARCHITECT', 'Final Boss of The Forgotten Forest. Once a guardian of structure, now twisted by AETHER into a monument of ruined markup.', 300, 22, 'assets/bosses/broken-architect.png', 'boss')
ON CONFLICT (chapter_id, name) DO UPDATE SET
    description = EXCLUDED.description,
    hp = EXCLUDED.hp,
    damage = EXCLUDED.damage,
    sprite_path = EXCLUDED.sprite_path,
    enemy_type = EXCLUDED.enemy_type;

-- 3. QUESTIONS (Prologue + Chapter 1: HTML & CSS)
-- Clear existing Chapter 0 & 1 questions on re-seed to prevent duplicates
DELETE FROM public.questions
WHERE chapter_id IN (SELECT id FROM public.chapters WHERE chapter_number IN (0, 1));

WITH ch0 AS (SELECT id FROM public.chapters WHERE chapter_number = 0)
INSERT INTO public.questions (chapter_id, topic, question_type, difficulty, question_text, code_snippet, choices, correct_answer, explanation, points)
VALUES
    ((SELECT id FROM ch0), 'HTML Basics', 'multiple_choice', 'easy',
     'What does HTML stand for in building the structure of the Digital Kingdom?',
     NULL,
     '["HyperText Markup Language", "High Transfer Machine Logic", "Hyperlink Terminal Mode List", "Host Textual Module Layer"]'::jsonb,
     'HyperText Markup Language',
     'HTML (HyperText Markup Language) defines the core structure and elements of every web page.', 20),
    ((SELECT id FROM ch0), 'CSS Basics', 'true_false', 'easy',
     'CSS is used to control the visual presentation, colors, and layout of HTML elements.',
     'body { color: #e2e8f0; background: #0f172a; }',
     '["True", "False"]'::jsonb,
     'True',
     'Cascading Style Sheets (CSS) style the visual appearance and layout of HTML documents.', 20),
    ((SELECT id FROM ch0), 'HTML Tags', 'complete_code', 'easy',
     'Complete the closing tag for this paragraph element:',
     '<p>Welcome to the Digital Kingdom! ___',
     '["</p>", "<p/>", "[/p]", "<end>"]'::jsonb,
     '</p>',
     'Standard HTML container elements close with a forward slash before the tag name: </p>.', 20);

WITH ch1 AS (SELECT id FROM public.chapters WHERE chapter_number = 1)
INSERT INTO public.questions (chapter_id, topic, question_type, difficulty, question_text, code_snippet, choices, correct_answer, explanation, points)
VALUES
    -- EASY (HTML Structure, Headings, Paragraphs, Links, Images, Lists, CSS Syntax, Colors)
    ((SELECT id FROM ch1), 'HTML Document Structure', 'multiple_choice', 'easy',
     'Which declaration must appear at the very top of an HTML5 document?',
     NULL,
     '["<!DOCTYPE html>", "<html5>", "<doctype HTML5>", "<?html version=\"5\"?>"]'::jsonb,
     '<!DOCTYPE html>',
     '<!DOCTYPE html> tells the browser to render the document in standards-compliant HTML5 mode.', 20),

    ((SELECT id FROM ch1), 'Headings', 'multiple_choice', 'easy',
     'Which HTML tag represents the highest-level (most important) heading on a page?',
     NULL,
     '["<h1>", "<heading>", "<h6>", "<head>"]'::jsonb,
     '<h1>',
     'HTML headings range from <h1> (most important) to <h6> (least important). <head> holds metadata, not visible headings.', 20),

    ((SELECT id FROM ch1), 'Paragraphs', 'find_error', 'easy',
     'Find the error in this HTML snippet:',
     E'1: <p>The forest code is healing.\n2: <p>Walk toward the light.<p>',
     '["Line 2 ends with <p> instead of a closing </p> tag", "Paragraphs must use <para>", "Line 1 cannot have a period", "Two paragraphs are not allowed"]'::jsonb,
     'Line 2 ends with <p> instead of a closing </p> tag',
     'Closing tags require a slash: </p>. Writing <p> at the end opens another paragraph instead of closing it.', 20),

    ((SELECT id FROM ch1), 'Links', 'complete_code', 'easy',
     'Complete the attribute needed to specify a hyperlink destination:',
     '<a ___="https://elarion.dev">Enter the Sanctum</a>',
     '["href", "src", "link", "url"]'::jsonb,
     'href',
     'The href (Hypertext Reference) attribute specifies the URL that an <a> link navigates to.', 20),

    ((SELECT id FROM ch1), 'Images', 'complete_code', 'easy',
     'Complete the <img> tag to provide accessible alternative text if the image fails to load:',
     '<img src="forest.png" ___="The Forgotten Forest">',
     '["alt", "title", "caption", "text"]'::jsonb,
     'alt',
     'The alt attribute provides fallback text for screen readers and broken image links.', 20),

    ((SELECT id FROM ch1), 'Lists', 'multiple_choice', 'easy',
     'Which HTML tag creates a bulleted (unordered) list?',
     NULL,
     '["<ul>", "<ol>", "<dl>", "<list>"]'::jsonb,
     '<ul>',
     '<ul> stands for Unordered List (bullets), whereas <ol> creates a numbered Ordered List.', 20),

    ((SELECT id FROM ch1), 'CSS Syntax', 'find_error', 'easy',
     'Spot the syntax error in this CSS rule:',
     E'1: h1 {\n2:   color = #38bdf8;\n3:   font-size: 24px;\n4: }',
     '["Line 2 uses = instead of : between property and value", "Line 3 should not end with a semicolon", "h1 needs a dot prefix", "Hex colors need quotes"]'::jsonb,
     'Line 2 uses = instead of : between property and value',
     'CSS declarations always separate a property and its value with a colon (:), e.g., color: #38bdf8;.', 20),

    ((SELECT id FROM ch1), 'Colors', 'true_false', 'easy',
     'In CSS, the hex color #000000 represents pure black and #FFFFFF represents pure white.',
     '.night { background-color: #000000; color: #FFFFFF; }',
     '["True", "False"]'::jsonb,
     'True',
     'Hex colors encode Red, Green, Blue from 00 (no light = black) to FF (full intensity = white).', 20),

    ((SELECT id FROM ch1), 'Backgrounds', 'complete_code', 'easy',
     'Complete the CSS property that prevents a background image from tiling repeatedly:',
     E'.forest-bg {\n  background-image: url("canopy.png");\n  ___: no-repeat;\n}',
     '["background-repeat", "background-tile", "image-repeat", "bg-loop"]'::jsonb,
     'background-repeat',
     'Setting background-repeat: no-repeat displays the background image only once without repeating.', 20),

    ((SELECT id FROM ch1), 'HTML Document Structure', 'true_false', 'easy',
     'Visible page content such as headings, images, and buttons should be placed inside the <body> element, not <head>.',
     NULL,
     '["True", "False"]'::jsonb,
     'True',
     '<head> contains document metadata (title, stylesheets, meta tags), while <body> holds all rendered page content.', 20),

    -- MEDIUM (Tables, Forms, Semantic HTML, Selectors, Margins & Padding, Borders, Display, Position)
    ((SELECT id FROM ch1), 'Tables', 'multiple_choice', 'medium',
     'Which sequence of HTML tags properly defines a table row containing a header cell?',
     NULL,
     '["<tr><th>Hero</th></tr>", "<td><tr>Hero</tr></td>", "<row><head>Hero</head></row>", "<th><tr>Hero</tr></th>"]'::jsonb,
     '<tr><th>Hero</th></tr>',
     'Table rows are defined with <tr>, and header cells inside a row use <th> (standard data cells use <td>).', 30),

    ((SELECT id FROM ch1), 'Forms', 'complete_code', 'medium',
     'Complete the <label> attribute so clicking the label focuses the matching input field:',
     E'<label ___="seeker-name">Code Seeker</label>\n<input id="seeker-name" type="text">',
     '["for", "target", "bind", "name"]'::jsonb,
     'for',
     'A <label> links to an <input> when its for attribute matches the input''s id attribute.', 30),

    ((SELECT id FROM ch1), 'Semantic HTML', 'multiple_choice', 'medium',
     'Which semantic HTML5 tag best wraps a site''s primary navigation links?',
     NULL,
     '["<nav>", "<div class=\"links\">", "<menu-bar>", "<section>"]'::jsonb,
     '<nav>',
     '<nav> semantically identifies major navigation blocks for browsers, assistive tech, and search engines.', 30),

    ((SELECT id FROM ch1), 'CSS Selectors', 'predict_output', 'medium',
     'Which element(s) will turn emerald green (#22c55e) with this CSS rule?',
     E'.shrine > p { color: #22c55e; }\n\n<div class="shrine">\n  <p>Alpha</p>\n  <div><p>Beta</p></div>\n</div>',
     '["Only Alpha", "Both Alpha and Beta", "Only Beta", "Neither Alpha nor Beta"]'::jsonb,
     'Only Alpha',
     'The child combinator (>) matches ONLY direct children. Beta is nested inside an inner <div>, so it is not matched.', 30),

    ((SELECT id FROM ch1), 'Margins and Padding', 'multiple_choice', 'medium',
     'In the CSS Box Model, which property adds space INSIDE an element''s border (between content and border)?',
     E'.card {\n  margin: 20px;\n  border: 2px solid #fff;\n  padding: 16px;\n}',
     '["padding", "margin", "outline", "gap"]'::jsonb,
     'padding',
     'Padding is inner spacing between content and the border; margin is outer spacing outside the border.', 30),

    ((SELECT id FROM ch1), 'Borders', 'predict_output', 'medium',
     'What border style does this shorthand produce?',
     '.gate { border: 4px dashed #f59e0b; }',
     '["A 4px wide amber dashed border on all four sides", "A 4px solid border only on top", "Four separate borders", "Invalid CSS syntax"]'::jsonb,
     'A 4px wide amber dashed border on all four sides',
     'The border shorthand takes width, style, and color in one declaration applied to all four sides.', 30),

    ((SELECT id FROM ch1), 'Display', 'true_false', 'medium',
     'An element with display: inline ignores explicit width and height CSS properties.',
     'span { display: inline; width: 200px; height: 80px; }',
     '["True", "False"]'::jsonb,
     'True',
     'Pure inline elements size to their content and ignore width/height. Use inline-block or block to apply explicit dimensions.', 30),

    ((SELECT id FROM ch1), 'Position', 'multiple_choice', 'medium',
     'An element has position: absolute. Which ancestor does it position itself relative to?',
     NULL,
     '["The nearest ancestor with a non-static position (e.g., relative)", "Always its immediate parent element", "Always the browser viewport", "The nearest <body> sibling"]'::jsonb,
     'The nearest ancestor with a non-static position (e.g., relative)',
     'Absolutely positioned elements anchor to their nearest positioned ancestor (relative, absolute, fixed, or sticky), or the initial containing block if none exists.', 30),

    ((SELECT id FROM ch1), 'Forms', 'find_error', 'medium',
     'Find the problem preventing these two radio buttons from acting as a single mutually exclusive group:',
     E'<input type="radio" name="class1" value="mage"> Mage\n<input type="radio" name="class2" value="knight"> Knight',
     '["They have different name attributes instead of sharing the same name", "Radio buttons require type=\"select\"", "Values cannot be strings", "Radio inputs must be inside a <table>"]'::jsonb,
     'They have different name attributes instead of sharing the same name',
     'Radio buttons belong to the same selectable group only when they share an identical name attribute.', 30),

    ((SELECT id FROM ch1), 'CSS Selectors', 'predict_output', 'medium',
     'Which color wins for <p id="lore" class="text"> due to CSS specificity?',
     E'p { color: gray; }\n.text { color: cyan; }\n#lore { color: gold; }',
     '["gold", "cyan", "gray", "Browser default black"]'::jsonb,
     'gold',
     'ID selectors (#lore) have higher specificity (1,0,0) than class selectors (0,1,0) and element selectors (0,0,1).', 30),

    -- HARD (Flexbox, Grid, Responsive Design, Box Sizing, Semantic Mastery)
    ((SELECT id FROM ch1), 'Flexbox', 'complete_code', 'hard',
     'Complete the CSS properties to center a child BOTH horizontally and vertically inside a flex container:',
     E'.sanctum {\n  display: flex;\n  justify-content: center;\n  ___: center;\n}',
     '["align-items", "vertical-align", "flex-center", "place-self"]'::jsonb,
     'align-items',
     'With default flex-direction: row, justify-content centers along the horizontal main axis and align-items centers along the vertical cross axis.', 50),

    ((SELECT id FROM ch1), 'Flexbox', 'predict_output', 'hard',
     'In a flex container with flex-direction: column, which axis does justify-content control?',
     E'.panel {\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n}',
     '["The vertical axis (top to bottom)", "The horizontal axis (left to right)", "The z-index stacking order", "Neither axis"]'::jsonb,
     'The vertical axis (top to bottom)',
     'justify-content ALWAYS aligns items along the main axis. Changing flex-direction to column rotates the main axis to vertical.', 50),

    ((SELECT id FROM ch1), 'CSS Grid', 'predict_output', 'hard',
     'How many columns does this CSS Grid container create, and how is space divided?',
     E'.arena {\n  display: grid;\n  grid-template-columns: 1fr 2fr 1fr;\n}',
     '["3 columns where the middle column is twice as wide as each side column", "4 equal columns", "3 rows stacked vertically", "1 column spanning 4 fractional units"]'::jsonb,
     '3 columns where the middle column is twice as wide as each side column',
     'fr units divide available free space proportionally: 1fr + 2fr + 1fr = 4 parts (25%, 50%, 25%).', 50),

    ((SELECT id FROM ch1), 'CSS Grid', 'complete_code', 'hard',
     'Complete the rule so an item spans across 2 columns in a CSS Grid:',
     E'.banner {\n  ___: span 2;\n}',
     '["grid-column", "col-span", "flex-grow", "column-width"]'::jsonb,
     'grid-column',
     'grid-column: span 2 makes a grid item stretch across two horizontal grid tracks.', 50),

    ((SELECT id FROM ch1), 'Responsive Design', 'find_error', 'hard',
     'Find the bug in this mobile responsive media query:',
     E'1: @media (max-width: 768px) {\n2:   .sidebar { display: none; }\n3:   .hud { font-size: 12px }\n4: }\n/* Viewport meta tag is missing from <head> */',
     '["Without <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">, mobile browsers scale the page instead of matching 768px accurately", "max-width cannot use pixels", "display: none is invalid inside @media", "Line 3 requires !important"]'::jsonb,
     'Without <meta name="viewport" content="width=device-width, initial-scale=1.0">, mobile browsers scale the page instead of matching 768px accurately',
     'Mobile browsers default to a virtual desktop viewport unless the viewport meta tag sets width=device-width.', 50),

    ((SELECT id FROM ch1), 'Margins and Padding', 'predict_output', 'hard',
     'What is the TOTAL rendered width of .box?',
     E'.box {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 20px;\n  border: 5px solid #38bdf8;\n}',
     '["200px", "250px", "240px", "210px"]'::jsonb,
     '200px',
     'With box-sizing: border-box, padding and border are included INSIDE the declared 200px width (unlike content-box which would total 250px).', 50),

    -- BOSS CHALLENGES (THE BROKEN ARCHITECT & THE LAYOUT DESTROYER)
    ((SELECT id FROM ch1), 'Semantic HTML', 'find_error', 'boss',
     'STRUCTURAL RESTORATION [Phase 1]: Repair the corrupted landmark structure of the Sanctum page:',
     E'<header>\n  <main>\n    <h1>The Forgotten Forest</h1>\n  </main>\n</header>\n<main><p>Forest lore</p></main>',
     '["A document should have only one visible <main> landmark, and <main> must not be nested inside <header>", "<h1> cannot be inside <header>", "<p> is forbidden inside <main>", "<header> must always come after <main>"]'::jsonb,
     'A document should have only one visible <main> landmark, and <main> must not be nested inside <header>',
     'HTML5 semantics require <main> to be a top-level landmark (never inside <header>, <nav>, <aside>, or <footer>) and unique among visible landmarks.', 60),

    ((SELECT id FROM ch1), 'CSS Grid', 'complete_code', 'boss',
     'STRUCTURAL RESTORATION [Phase 2]: Rebuild the responsive card grid so columns auto-fit with at least 220px width:',
     E'.relic-grid {\n  display: grid;\n  grid-template-columns: repeat(___, minmax(220px, 1fr));\n  gap: 1rem;\n}',
     '["auto-fit", "responsive", "wrap", "flex"]'::jsonb,
     'auto-fit',
     'repeat(auto-fit, minmax(220px, 1fr)) automatically creates as many responsive columns as fit without needing manual breakpoints.', 60),

    ((SELECT id FROM ch1), 'Flexbox', 'predict_output', 'boss',
     'BOX MODEL CRUSH COUNTER: What happens to three 200px flex items inside a 450px flex container with default flex-wrap?',
     E'.bridge {\n  display: flex;\n  width: 450px;\n}\n.pillar { width: 200px; }',
     '["They stay on one row and shrink to ~150px each because flex-wrap defaults to nowrap and flex-shrink defaults to 1", "The third pillar wraps to a second line automatically", "The container expands to 600px", "CSS throws a layout error"]'::jsonb,
     'They stay on one row and shrink to ~150px each because flex-wrap defaults to nowrap and flex-shrink defaults to 1',
     'By default, Flexbox sets flex-wrap: nowrap and flex-shrink: 1, compressing items to fit the single row unless flex-wrap: wrap is declared.', 55),

    ((SELECT id FROM ch1), 'Position', 'predict_output', 'boss',
     'STRUCTURAL RESTORATION [Phase 3]: How does position: sticky behave on a chapter HUD bar?',
     E'.hud-bar {\n  position: sticky;\n  top: 0;\n}',
     '["It scrolls normally until reaching top: 0 of its scroll container, then sticks within its parent bounds", "It stays fixed permanently even after its parent container scrolls away", "It removes the element completely from document flow immediately", "It only works inside a <table>"]'::jsonb,
     'It scrolls normally until reaching top: 0 of its scroll container, then sticks within its parent bounds',
     'position: sticky acts like relative positioning until the threshold (top: 0) is crossed, then behaves like fixed inside its containing block.', 55),

    ((SELECT id FROM ch1), 'Responsive Design', 'multiple_choice', 'boss',
     'FINAL RESTORATION SEAL: Which CSS unit scales relative to the root <html> element''s font-size for consistent accessible typography?',
     E'html { font-size: 16px; }\n.title { font-size: 2___; /* 32px */ }',
     '["rem", "em", "vw", "pt"]'::jsonb,
     'rem',
     'rem (root em) always multiplies the root <html> font-size, avoiding compounding size shifts from nested parent font sizes.', 60),

    ((SELECT id FROM ch1), 'CSS Selectors', 'find_error', 'boss',
     'BREAK THE ARCHITECT''S SHIELD: Why does the hover glow fail to appear on .core-btn?',
     E'1: .core-btn:hover {\n2:   box-shadow: 0 0 16px #38bdf8;\n3: }\n4: .core-btn {\n5:   box-shadow: none !important;\n6: }',
     '["Line 5 uses !important on .core-btn, overriding the :hover rule unless :hover also avoids being beaten", ":hover cannot animate box-shadow", "Line 2 needs 4 shadow numbers", "Class selectors cannot have pseudo-classes"]'::jsonb,
     'Line 5 uses !important on .core-btn, overriding the :hover rule unless :hover also avoids being beaten',
     '!important overrides normal specificity order—even higher-specificity pseudo-classes like :hover—making it dangerous for interactive states.', 60);
