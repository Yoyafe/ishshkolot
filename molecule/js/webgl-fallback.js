/* הודעה ברורה במכשיר שאין בו תמיכה בתצוגה תלת־ממדית (WebGL).
   קובץ נפרד, כדי לא לגעת ב-bundle.js. */
(function () {
  function hasWebGL() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }
  if (hasWebGL()) return;

  var graph = document.getElementById("graph");
  if (!graph) return;

  function show() {
    if (document.getElementById("webgl-msg")) return;
    graph.innerHTML =
      '<div id="webgl-msg" style="position:absolute;inset:0;display:flex;flex-direction:column;gap:16px;align-items:center;justify-content:center;text-align:center;padding:30px;color:#cdd3f5;font:400 16px/1.7 Rubik,sans-serif;">' +
      "<div>המולקולה היא תצוגה תלת־ממדית, והדפדפן הזה לא תומך בה או שהתמיכה כבויה.<br>כל האתרים והנושאים זמינים גם ברשימה.</div>" +
      '<button type="button" id="webgl-to-list" style="min-height:48px;padding:10px 24px;border:0;border-radius:12px;background:#cdd3f5;color:#14172b;font:700 16px Rubik,sans-serif;cursor:pointer;">לאינדקס א-ב</button>' +
      "</div>";
    document.getElementById("webgl-to-list").addEventListener("click", function () {
      var b = document.getElementById("btn-list");
      if (b) b.click();
    });
  }

  show();
  // הקוד הראשי כותב לכאן הודעת שגיאה כללית כשהגרף לא עולה; מחליפים אותה בהסבר
  new MutationObserver(show).observe(graph, { childList: true });
})();
