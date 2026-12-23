// Old links such as /#now went to the app, which now lives at /app.
if (/^#(home|now|claims|case|lookup|find)\b/.test(location.hash)) location.replace(`app${location.hash}`);
document.documentElement.classList.add("js");
