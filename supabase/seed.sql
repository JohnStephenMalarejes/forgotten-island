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
    (2, 'Chapter 2: The Engine of Creation', 'Journey into The Dynamic Kingdom to rebuild server logic and responsive layouts with PHP and Bootstrap.', 'PHP & Bootstrap', 'assets/maps/chapter-2-kingdom.json', TRUE),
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

-- 2. ENEMY DEFINITIONS (Prologue, Chapter 1 & Chapter 2)
WITH ch0 AS (SELECT id FROM public.chapters WHERE chapter_number = 0),
     ch1 AS (SELECT id FROM public.chapters WHERE chapter_number = 1),
     ch2 AS (SELECT id FROM public.chapters WHERE chapter_number = 2)
INSERT INTO public.enemy_definitions (chapter_id, name, description, hp, damage, sprite_path, enemy_type)
VALUES
    ((SELECT id FROM ch0), 'Corrupted Fragment', 'A flickering spark of broken code guarding the portal out of ELARION_CORE.exe.', 40, 10, 'assets/enemies/missing-tag.png', 'tutorial'),
    ((SELECT id FROM ch1), 'Missing Tag', 'A jagged void born from an unclosed HTML element. Drains structural integrity.', 60, 12, 'assets/enemies/missing-tag.png', 'normal'),
    ((SELECT id FROM ch1), 'Broken Element', 'A malformed DOM node with scrambled attributes wandering the forest canopy.', 70, 14, 'assets/enemies/broken-element.png', 'normal'),
    ((SELECT id FROM ch1), 'CSS Glitch', 'A shimmering prism of conflicting selectors and broken color hex values.', 80, 15, 'assets/enemies/css-glitch.png', 'normal'),
    ((SELECT id FROM ch1), 'Layout Phantom', 'A ghostly figure whose padding, margins, and floats warp nearby ground.', 90, 16, 'assets/enemies/layout-phantom.png', 'normal'),
    ((SELECT id FROM ch1), 'The Layout Destroyer', 'Mini-Boss of the Shattered Bridge. Crushes travelers beneath overflowing boxes and broken flex containers.', 180, 20, 'assets/bosses/layout-destroyer.png', 'mini_boss'),
    ((SELECT id FROM ch1), 'THE BROKEN ARCHITECT', 'Final Boss of The Forgotten Forest. Once a guardian of structure, now twisted by AETHER into a monument of ruined markup.', 300, 22, 'assets/bosses/broken-architect.png', 'boss'),
    ((SELECT id FROM ch2), 'Variable Thief', 'A hooded phantom that strips $ signs and steals undeclared PHP variables.', 70, 14, 'assets/enemies/variable-thief.png', 'normal'),
    ((SELECT id FROM ch2), 'Loop Creature', 'A spiraling construct trapped in a runaway while-loop with no exit condition.', 80, 15, 'assets/enemies/loop-creature.png', 'normal'),
    ((SELECT id FROM ch2), 'Function Phantom', 'A spectral echo that swallows return values and scrambles Bootstrap cards.', 90, 16, 'assets/enemies/function-phantom.png', 'normal'),
    ((SELECT id FROM ch2), 'Form Corruptor', 'A warped payload stalker hunting unsanitized $_POST forms and broken grid rows.', 100, 17, 'assets/enemies/form-corruptor.png', 'normal'),
    ((SELECT id FROM ch2), 'The Infinite Loop', 'Mini-Boss of the Circuit Bridge. Traps travelers inside an endless execution cycle!', 200, 19, 'assets/bosses/infinite-loop.png', 'mini_boss'),
    ((SELECT id FROM ch2), 'THE LOGIC DEVOURER', 'Final Boss of The Dynamic Kingdom. Restore all 3 Engine Pillars to defeat it!', 320, 21, 'assets/bosses/logic-devourer.png', 'boss')
ON CONFLICT (chapter_id, name) DO UPDATE SET
    description = EXCLUDED.description,
    hp = EXCLUDED.hp,
    damage = EXCLUDED.damage,
    sprite_path = EXCLUDED.sprite_path,
    enemy_type = EXCLUDED.enemy_type;

-- 3. QUESTIONS (Prologue + Chapter 1: HTML & CSS + Chapter 2: PHP & Bootstrap)
-- Clear existing Chapter 0, 1 & 2 questions on re-seed to prevent duplicates
DELETE FROM public.questions
WHERE chapter_id IN (SELECT id FROM public.chapters WHERE chapter_number IN (0, 1, 2));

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

-- 4. CHAPTER 2 QUESTIONS (PHP & Bootstrap — 32 questions covering all 20 topics & 5 question types)
WITH ch2 AS (SELECT id FROM public.chapters WHERE chapter_number = 2)
INSERT INTO public.questions (chapter_id, topic, question_type, difficulty, question_text, code_snippet, choices, correct_answer, explanation, points)
VALUES
    -- EASY (10)
    ((SELECT id FROM ch2), 'PHP Syntax', 'complete_code', 'easy',
     'Complete the standard opening tag that starts a PHP script block:',
     E'___\n  echo "Welcome to The Dynamic Kingdom!";\n?>',
     '["<?php", "<php>", "<?script", "<%php"]'::jsonb,
     '<?php',
     'Every standard PHP code block begins with <?php and optionally closes with ?>.', 20),

    ((SELECT id FROM ch2), 'Variables', 'multiple_choice', 'easy',
     'Which symbol must precede every variable name in PHP?',
     NULL,
     '["$", "@", "#", "%"]'::jsonb,
     '$',
     'All PHP variables start with a dollar sign ($), such as $heroName = "Code Seeker";.', 20),

    ((SELECT id FROM ch2), 'PHP Syntax', 'find_error', 'easy',
     'Find the syntax error in this PHP snippet:',
     E'<?php\n$realm = "Dynamic Kingdom"\necho $realm;\n?>',
     '["Line 2 is missing a semicolon (;) at the end of the statement", "Strings in PHP cannot use double quotes", "echo must be written in uppercase ECHO()", "$realm cannot contain lowercase letters"]'::jsonb,
     'Line 2 is missing a semicolon (;) at the end of the statement',
     'Every PHP statement must end with a semicolon (;). Omitting it triggers a parse error.', 20),

    ((SELECT id FROM ch2), 'Data Types', 'predict_output', 'easy',
     'What PHP data type does var_dump($isRestored); report?',
     E'<?php\n$isRestored = true;\nvar_dump($isRestored);\n?>',
     '["bool(true)", "string(4) \"true\"", "int(1)", "array(1)"]'::jsonb,
     'bool(true)',
     'true and false (without quotes) are Boolean values, reported by var_dump() as bool(true).', 20),

    ((SELECT id FROM ch2), 'Operators', 'complete_code', 'easy',
     'Complete the PHP operator used to concatenate (join) two strings:',
     E'<?php\n$title = "Code " ___ "Seeker";\necho $title;\n?>',
     '[".", "+", "&", "::"]'::jsonb,
     '.',
     'PHP uses the dot (.) operator to concatenate strings, whereas + performs numeric addition.', 20),

    ((SELECT id FROM ch2), 'Containers', 'multiple_choice', 'easy',
     'In Bootstrap, which container class spans 100% of the viewport width at every screen size?',
     NULL,
     '[".container-fluid", ".container-full", ".container-100", ".container-wide"]'::jsonb,
     '.container-fluid',
     '.container-fluid always spans width: 100% across all breakpoints, while .container uses fixed responsive max-widths.', 20),

    ((SELECT id FROM ch2), 'Buttons', 'complete_code', 'easy',
     'Complete the Bootstrap classes to style a green success button:',
     '<button class="___ btn-success">Restore Engine</button>',
     '["btn", "button", "bs-btn", "control"]'::jsonb,
     'btn',
     'Bootstrap buttons require the base .btn class paired with a variant class like .btn-primary or .btn-success.', 20),

    ((SELECT id FROM ch2), 'Cards', 'multiple_choice', 'easy',
     'Which Bootstrap class wraps the padded main content inside a .card component?',
     E'<div class="card">\n  <div class="___">\n    <h5 class="card-title">PHP Relic</h5>\n  </div>\n</div>',
     '["card-body", "card-inner", "card-box", "card-main"]'::jsonb,
     'card-body',
     '.card-body provides clean internal padding for card titles, text, and action buttons.', 20),

    ((SELECT id FROM ch2), 'Bootstrap Forms', 'true_false', 'easy',
     'In Bootstrap, adding class="form-control" to an <input> gives it full-width responsive styling and focus borders.',
     E'<label class="form-label">Seeker Name</label>\n<input type="text" class="form-control">',
     '["True", "False"]'::jsonb,
     'True',
     '.form-control styles textual inputs and textareas with consistent padding, borders, and focus states.', 20),

    ((SELECT id FROM ch2), 'Components', 'multiple_choice', 'easy',
     'Which Bootstrap component displays a contextual status banner like a warning or success message?',
     E'<div class="alert alert-warning" role="alert">\n  Loop energy rising!\n</div>',
     '["Alert", "Breadcrumb", "Carousel", "Pagination"]'::jsonb,
     'Alert',
     'Bootstrap Alerts (.alert with variants like .alert-success or .alert-warning) show contextual feedback banners.', 20),

    -- MEDIUM (10)
    ((SELECT id FROM ch2), 'Conditions', 'predict_output', 'medium',
     'What does this PHP conditional output?',
     E'<?php\n$hp = 75;\nif ($hp >= 100) {\n  echo "Full";\n} elseif ($hp >= 50) {\n  echo "Steady";\n} else {\n  echo "Low";\n}\n?>',
     '["Steady", "Full", "Low", "SteadyLow"]'::jsonb,
     'Steady',
     '$hp is 75, so the first condition fails ($hp >= 100 is false) and the elseif ($hp >= 50) executes.', 30),

    ((SELECT id FROM ch2), 'Operators', 'predict_output', 'medium',
     'What is the result of comparing "5" === 5 in PHP?',
     E'<?php\nvar_dump("5" === 5);\n?>',
     '["bool(false)", "bool(true)", "int(5)", "Syntax error"]'::jsonb,
     'bool(false)',
     'The identical operator (===) checks BOTH value and data type. String "5" is not identical to integer 5.', 30),

    ((SELECT id FROM ch2), 'Loops', 'predict_output', 'medium',
     'What does this PHP for loop output?',
     E'<?php\nfor ($i = 1; $i <= 3; $i++) {\n  echo $i . "-";\n}\n?>',
     '["1-2-3-", "0-1-2-", "1-2-", "1-2-3-4-"]'::jsonb,
     '1-2-3-',
     'The loop runs for $i = 1, 2, and 3, printing each number followed by a hyphen.', 30),

    ((SELECT id FROM ch2), 'Arrays', 'complete_code', 'medium',
     'Complete the loop keyword designed to iterate over every key/value in a PHP array:',
     E'<?php\n$cores = ["HTML", "CSS", "PHP"];\n___ ($cores as $core) {\n  echo $core . " ";\n}\n?>',
     '["foreach", "forin", "each", "loop"]'::jsonb,
     'foreach',
     'foreach ($array as $item) cleanly iterates over indexed and associative arrays in PHP.', 30),

    ((SELECT id FROM ch2), 'Functions', 'predict_output', 'medium',
     'What does this PHP function call print?',
     E'<?php\nfunction boost($dmg, $bonus = 10) {\n  return $dmg + $bonus;\n}\necho boost(25);\n?>',
     '["35", "25", "10", "Error: missing argument"]'::jsonb,
     '35',
     'Because $bonus has a default parameter value of 10, calling boost(25) returns 25 + 10 = 35.', 30),

    ((SELECT id FROM ch2), 'GET and POST', 'multiple_choice', 'medium',
     'Which HTTP method and PHP superglobal should be used when submitting sensitive form data like a password?',
     NULL,
     '["POST method with $_POST", "GET method with $_GET", "URL method with $_QUERY", "ECHO method with $_FORM"]'::jsonb,
     'POST method with $_POST',
     'POST sends form data in the HTTP request body rather than exposing it in the URL query string like GET.', 30),

    ((SELECT id FROM ch2), 'Grid System', 'multiple_choice', 'medium',
     'How many total columns make up one horizontal .row in the Bootstrap grid system?',
     E'<div class="row">\n  <div class="col-md-4">A</div>\n  <div class="col-md-4">B</div>\n  <div class="col-md-4">C</div>\n</div>',
     '["12 columns", "10 columns", "16 columns", "8 columns"]'::jsonb,
     '12 columns',
     'Bootstrap uses a 12-column flexbox grid, so three col-md-4 columns divide a row into 3 equal thirds (4+4+4=12).', 30),

    ((SELECT id FROM ch2), 'Responsive Design', 'predict_output', 'medium',
     'How does <div class="col-12 col-lg-6"> behave across screen sizes in Bootstrap?',
     E'<div class="row">\n  <div class="col-12 col-lg-6">Panel A</div>\n  <div class="col-12 col-lg-6">Panel B</div>\n</div>',
     '["Full width (stacked) on smaller screens, and half width (2 columns) on large screens (>= 992px)", "Always 6 columns wide on phones and 12 on desktops", "Hidden on mobile devices", "Creates 18 columns on a single row"]'::jsonb,
     'Full width (stacked) on smaller screens, and half width (2 columns) on large screens (>= 992px)',
     'Bootstrap is mobile-first: col-12 stacks full-width by default, and col-lg-6 switches to 6/12 (50%) at the lg breakpoint.', 30),

    ((SELECT id FROM ch2), 'Navbar', 'complete_code', 'medium',
     'Complete the Bootstrap navbar class so links expand horizontally on large screens and collapse on smaller ones:',
     E'<nav class="navbar ___-lg navbar-dark bg-dark">\n  <a class="navbar-brand" href="#">Kingdom</a>\n</nav>',
     '["navbar-expand", "navbar-open", "navbar-flex", "navbar-show"]'::jsonb,
     'navbar-expand',
     '.navbar-expand-{sm|md|lg|xl} controls the responsive breakpoint where the navbar switches from collapsed to expanded.', 30),

    ((SELECT id FROM ch2), 'Modals', 'complete_code', 'medium',
     'Complete the Bootstrap 5 button attribute that opens a modal dialog with id="questModal":',
     E'<button class="btn btn-primary"\n  ___="modal"\n  data-bs-target="#questModal">\n  Open Quest\n</button>',
     '["data-bs-toggle", "data-open", "bs-modal", "href-modal"]'::jsonb,
     'data-bs-toggle',
     'Bootstrap 5 prefixes JavaScript data attributes with data-bs-, using data-bs-toggle="modal" and data-bs-target="#id".', 30),

    -- HARD (6)
    ((SELECT id FROM ch2), 'Loops', 'find_error', 'hard',
     'Why does this PHP while loop turn into an Infinite Loop?',
     E'<?php\n$count = 1;\nwhile ($count <= 5) {\n  echo $count;\n}\n?>',
     '["$count is never incremented inside the loop, so $count <= 5 stays true forever", "while loops cannot compare integers with <=", "echo stops the loop after one run", "$count must start at 0 in PHP"]'::jsonb,
     '$count is never incremented inside the loop, so $count <= 5 stays true forever',
     'Without updating the loop condition (e.g., $count++), $count remains 1 forever and causes an infinite loop.', 50),

    ((SELECT id FROM ch2), 'Arrays', 'predict_output', 'hard',
     'What does this PHP associative array snippet print?',
     E'<?php\n$hero = ["name" => "Seeker", "lv" => 4];\n$hero["lv"] += 2;\necho $hero["name"] . ":" . $hero["lv"];\n?>',
     '["Seeker:6", "Seeker:42", "name:6", "Array:6"]'::jsonb,
     'Seeker:6',
     '$hero["lv"] starts at 4, += 2 updates it to 6, and string concatenation prints Seeker:6.', 50),

    ((SELECT id FROM ch2), 'Form Handling', 'complete_code', 'hard',
     'Complete the PHP function that safely escapes HTML characters from user input to prevent XSS attacks:',
     E'<?php\n$name = $_POST["username"] ?? "";\necho ___($name, ENT_QUOTES, "UTF-8");\n?>',
     '["htmlspecialchars", "strip_sql", "encode_post", "safe_echo"]'::jsonb,
     'htmlspecialchars',
     'htmlspecialchars() converts characters like <, >, and quotes into safe HTML entities, preventing Cross-Site Scripting (XSS).', 50),

    ((SELECT id FROM ch2), 'PHP and MySQL Connection', 'complete_code', 'hard',
     'Complete the PHP PDO method used to safely bind user values and prevent SQL injection:',
     E'<?php\n$stmt = $pdo->___("SELECT * FROM seekers WHERE email = ?");\n$stmt->execute([$email]);\n?>',
     '["prepare", "rawQuery", "concat", "inject"]'::jsonb,
     'prepare',
     'Prepared statements ($pdo->prepare() + execute()) separate SQL logic from user parameters, stopping SQL injection.', 50),

    ((SELECT id FROM ch2), 'Grid System', 'find_error', 'hard',
     'Why do these two Bootstrap columns fail to align properly inside the grid?',
     E'<div class="container">\n  <div class="col-md-6">Left</div>\n  <div class="col-md-6">Right</div>\n</div>',
     '["The columns are missing a parent <div class=\"row\"> wrapper inside .container", "col-md-6 columns cannot add up to 12", "Bootstrap columns must be <span> tags", ".container cannot hold more than one child"]'::jsonb,
     'The columns are missing a parent <div class="row"> wrapper inside .container',
     'In Bootstrap, .col-* elements must be direct children of a .row so negative gutters and flexbox wrapping work properly.', 50),

    ((SELECT id FROM ch2), 'Form Handling', 'find_error', 'hard',
     'Why is $_POST["hero_email"] always empty when this HTML form is submitted?',
     E'<form action="save.php" method="POST">\n  <input type="email" id="hero_email" class="form-control">\n  <button class="btn btn-primary">Save</button>\n</form>',
     '["The <input> has an id attribute but is missing name=\"hero_email\"", "method=\"POST\" must be lowercase", "type=\"email\" cannot be read by PHP", "Bootstrap .form-control disables form submission"]'::jsonb,
     'The <input> has an id attribute but is missing name="hero_email"',
     'Browsers only send form fields that have a name attribute; PHP reads keys from $_POST using the input name, not id.', 50),

    -- BOSS CHALLENGES (6)
    ((SELECT id FROM ch2), 'Loops', 'find_error', 'boss',
     'BREAK THE INFINITE LOOP: Why does this for loop run forever instead of counting down to 1?',
     E'<?php\nfor ($i = 5; $i >= 1; $i++) {\n  echo "Tick $i\\n";\n}\n?>',
     '["The update expression uses $i++ (increment) instead of $i-- (decrement), so $i >= 1 stays true", "for loops cannot count downward in PHP", "Double quotes cannot interpolate $i", "$i must be initialized to 0"]'::jsonb,
     'The update expression uses $i++ (increment) instead of $i-- (decrement), so $i >= 1 stays true',
     'Starting at 5 and incrementing ($i++) keeps $i >= 1 forever; counting down requires $i--.', 60),

    ((SELECT id FROM ch2), 'GET and POST', 'predict_output', 'boss',
     'ENGINE RESTORATION: What value is assigned to $page if the user visits kingdom.php with NO query string?',
     E'<?php\n$page = $_GET["page"] ?? 1;\necho $page;\n?>',
     '["1", "null", "Undefined index fatal crash", "0"]'::jsonb,
     '1',
     'The null coalescing operator (??) safely returns the fallback value (1) when $_GET["page"] is not set or is null.', 60),

    ((SELECT id FROM ch2), 'PHP and MySQL Connection', 'find_error', 'boss',
     'ENGINE RESTORATION: Why is this PHP + MySQL login query critically vulnerable?',
     E'<?php\n$user = $_POST["user"];\n$sql = "SELECT * FROM users WHERE username = ''$user''";\n$result = mysqli_query($conn, $sql);\n?>',
     '["Directly interpolating $_POST into SQL allows SQL Injection; use prepared statements with bind_param()", "mysqli_query() cannot execute SELECT statements", "$_POST values cannot be stored in $user", "Table names must be capitalized"]'::jsonb,
     'Directly interpolating $_POST into SQL allows SQL Injection; use prepared statements with bind_param()',
     'Concatenating raw $_POST input into SQL lets attackers inject SQL logic (like '' OR 1=1 --). Always use prepared statements.', 60),

    ((SELECT id FROM ch2), 'Functions', 'predict_output', 'boss',
     'LOGIC COUNTER: What does this PHP snippet output?',
     E'<?php\n$items = [10, 20, 30];\n$total = 0;\nforeach ($items as $v) {\n  if ($v === 20) continue;\n  $total += $v;\n}\necho $total;\n?>',
     '["40", "60", "10", "30"]'::jsonb,
     '40',
     'continue skips only the current iteration ($v === 20), so $total sums 10 + 30 = 40.', 55),

    ((SELECT id FROM ch2), 'Responsive Design', 'predict_output', 'boss',
     'GRID RESTORATION: On a medium tablet (md), how many cards appear per row with this Bootstrap 5 class?',
     E'<div class="row row-cols-1 row-cols-md-3 g-4">\n  <div class="col"><div class="card">1</div></div>\n  <div class="col"><div class="card">2</div></div>\n  <div class="col"><div class="card">3</div></div>\n</div>',
     '["3 cards per row on medium screens and up, with responsive gap spacing (g-4)", "1 card per row on all screen sizes", "4 cards per row because of g-4", "12 cards per row"]'::jsonb,
     '3 cards per row on medium screens and up, with responsive gap spacing (g-4)',
     'row-cols-1 stacks 1 column on phones, row-cols-md-3 switches to 3 equal columns at md (>= 768px), and g-4 sets grid gutters.', 60),

    ((SELECT id FROM ch2), 'Components', 'find_error', 'boss',
     'SEAL THE LOGIC DEVOURER: Why does this Bootstrap 5 navbar toggle button fail to open the mobile menu?',
     E'<button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#mainNav"></button>\n<div class="collapse navbar-collapse" id="topMenu">...</div>',
     '["data-bs-target=\"#mainNav\" does not match the collapsible menu id=\"topMenu\"", "navbar-toggler must use data-bs-toggle=\"modal\"", "navbar-collapse cannot be placed on a <div>", "Bootstrap navbars do not support mobile toggling"]'::jsonb,
     'data-bs-target="#mainNav" does not match the collapsible menu id="topMenu"',
     'The toggler''s data-bs-target selector (#mainNav) must exactly match the id attribute of the .navbar-collapse element.', 60);
