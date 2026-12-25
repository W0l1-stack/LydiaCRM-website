// Code samples in seven languages, all built from one endpoint contract.
// Used by the API reference page, the generator and the tests.
//
// LydiaSamples.build(contract, language, { path, query, body })
//   path  { id: "…" }, query { limit: 25 }, body any JSON value.
// Keys and addresses always come from environment variables.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LydiaSamples = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LANGUAGES = [["curl", "cURL"], ["python", "Python"], ["node", "Node.js"], ["php", "PHP"], ["go", "Go"], ["java", "Java"], ["ruby", "Ruby"]];
  // env and headers let the webhook guide reuse the same samples: its address
  // is the credential, so there is no key.
  const urlName = (c) => (c.env && c.env.url) || "LYDIA_BASE_URL";
  const extra = (c) => Object.entries(c.headers || {});
  const keyName = (c) => (c.stage === "beta" ? "LYDIA_BETA_KEY" : "LYDIA_API_KEY");
  const pathOf = (c, path) => c.path.replace(/\{(\w+)\}/g, (_m, n) => encodeURIComponent(path && path[n] !== undefined ? path[n] : "{" + n + "}"));
  const pairs = (query) => Object.entries(query || {}).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)]);
  const pretty = (v) => JSON.stringify(v, null, 2);
  const q = JSON.stringify;
  const quoted = (special) => (s) => (/[\n\r\t]/.test(s)
    ? '"' + s.replace(special, "\\$&").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t") + '"'
    : "'" + s.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'");
  const phpText = quoted(/[\\"$]/g), rubyText = quoted(/[\\"#]/g);
  const shell = (s) => "'" + s.replace(/'/g, "'\\''") + "'";
  const goText = (s) => (s.includes("`") ? q(s) : "`" + s + "`");
  const javaText = (s, pad) => '"""\n' + s.replace(/\\/g, "\\\\").replace(/"""/g, '\\"""').split("\n").map((l) => pad + l).join("\n") + '"""';

  // A JSON value as a literal of the language.
  function literal(value, lang, depth = 0) {
    const pad = (lang === "php" ? "    " : lang === "python" ? "    " : "  ").repeat(depth + 1), end = pad.slice(lang === "php" || lang === "python" ? 4 : 2);
    if (value === null) return { python: "None", ruby: "nil", php: "null", node: "null" }[lang];
    if (value === true || value === false) return lang === "python" ? (value ? "True" : "False") : String(value);
    if (typeof value === "number") return String(value);
    if (typeof value === "string") return lang === "php" ? phpText(value) : lang === "ruby" ? rubyText(value) : q(value);
    const list = Array.isArray(value), entries = list ? value.map((v) => [null, v]) : Object.entries(value);
    if (!entries.length) return list ? "[]" : lang === "php" ? "new stdClass()" : "{}";
    const [open, close] = list || lang === "php" ? ["[", "]"] : ["{", "}"];
    const key = (k) => (list ? "" : lang === "php" || lang === "ruby" ? (lang === "php" ? phpText : rubyText)(k) + " => " : lang === "node" && /^[A-Za-z_$][\w$]*$/.test(k) ? k + ": " : q(k) + ": ");
    return open + "\n" + entries.map(([k, v]) => pad + key(k) + literal(v, lang, depth + 1)).join(",\n") + (lang === "ruby" ? "" : ",") + "\n" + end + close;
  }

  const note = (c, mark) => (c.refusal ? `${mark} An API key always gets 403 here. A team member does this in LydiaCRM.\n` : c.stage === "beta" ? `${mark} Beta: your workspace opts in first, and the key is a Beta key.\n` : "");

  const make = {
    curl(c, p, query, body) {
      const lines = [`curl --fail-with-body${c.method === "GET" ? (query.length ? " --get" : "") : " -X " + c.method} "$${urlName(c)}${p}"`, ...(c.noKey ? [] : [`-H "Authorization: Bearer $${keyName(c)}"`]), ...extra(c).map(([k, v]) => `-H "${k}: ${v}"`)];
      if (c.method === "GET") query.forEach(([k, v]) => lines.push("--data-urlencode " + shell(k + "=" + v)));
      if (c.binary) lines.push("--output acceptance-evidence");
      if (body !== undefined) lines.push('-H "Content-Type: application/json"', "--data-binary @- <<'JSON'\n" + pretty(body) + "\nJSON");
      return note(c, "#") + lines.join(" \\\n  ");
    },
    python(c, p, query, body) {
      const out = ["import os", "import requests", "", "response = requests.request(", `    ${q(c.method)},`, `    os.environ["${urlName(c)}"]${p ? " + " + q(p) : ""},`, `    headers={${[...(c.noKey ? [] : [`"Authorization": "Bearer " + os.environ["${keyName(c)}"]`]), ...extra(c).map(([k, v]) => `${q(k)}: ${q(v)}`)].join(", ")}},`];
      if (query.length) out.push("    params={" + query.map(([k, v]) => `${q(k)}: ${q(v)}`).join(", ") + "},");
      if (body !== undefined) out.push("    json=" + literal(body, "python").replace(/\n/g, "\n    ") + ",");
      out.push("    timeout=30,", ")", "if not response.ok:", '    raise SystemExit(f"HTTP {response.status_code} {response.text}")');
      out.push(...(c.binary ? ['with open("acceptance-evidence", "wb") as file:', "    file.write(response.content)"] : ['print(response.json()["data"])']));
      return note(c, "#") + out.join("\n");
    },
    node(c, p, query, body) {
      const out = ["// Save as request.mjs and run: node request.mjs"];
      if (c.binary) out.push('import { writeFile } from "node:fs/promises";', "");
      out.push(`const url = new URL(process.env.${urlName(c)}${p ? " + " + q(p) : ""});`, ...query.map(([k, v]) => `url.searchParams.set(${q(k)}, ${q(v)});`), "", "const response = await fetch(url, {", `  method: ${q(c.method)},`, "  headers: {", ...(c.noKey ? [] : [`    Authorization: \`Bearer \${process.env.${keyName(c)}}\`,`]), ...extra(c).map(([k, v]) => `    ${q(k)}: ${q(v)},`));
      if (body !== undefined) out.push('    "Content-Type": "application/json",');
      out.push("  },");
      if (body !== undefined) out.push("  body: JSON.stringify(" + literal(body, "node").replace(/\n/g, "\n  ") + "),");
      out.push("});", "if (!response.ok) throw new Error(`HTTP ${response.status} ${await response.text()}`);");
      out.push(c.binary ? 'await writeFile("acceptance-evidence", Buffer.from(await response.arrayBuffer()));' : "const { data } = await response.json();\nconsole.log(data);");
      return note(c, "//") + out.join("\n");
    },
    php(c, p, query, body) {
      const out = ["<?php", ...(note(c, "//") ? [note(c, "//").trimEnd()] : [])];
      out.push(`$url = getenv('${urlName(c)}')${p ? " . " + phpText(p) : ""};`);
      if (query.length) out.push("$url .= '?' . http_build_query([" + query.map(([k, v]) => `${phpText(k)} => ${phpText(v)}`).join(", ") + "]);");
      out.push("", "$request = curl_init($url);", "curl_setopt_array($request, [", `    CURLOPT_CUSTOMREQUEST => ${phpText(c.method)},`, "    CURLOPT_RETURNTRANSFER => true,", "    CURLOPT_TIMEOUT => 30,", "    CURLOPT_HTTPHEADER => [", ...(c.noKey ? [] : [`        'Authorization: Bearer ' . getenv('${keyName(c)}'),`]), ...extra(c).map(([k, v]) => `        ${phpText(k + ": " + v)},`));
      if (body !== undefined) out.push("        'Content-Type: application/json',");
      out.push("    ],");
      if (body !== undefined) out.push("    CURLOPT_POSTFIELDS => json_encode(" + literal(body, "php").replace(/\n/g, "\n    ") + "),");
      out.push("]);", "$answer = curl_exec($request);", "$status = curl_getinfo($request, CURLINFO_RESPONSE_CODE);", "if ($answer === false || $status >= 400) {", "    fwrite(STDERR, \"HTTP $status \" . ($answer ?: curl_error($request)) . PHP_EOL);", "    exit(1);", "}");
      out.push(c.binary ? "file_put_contents('acceptance-evidence', $answer);" : "print_r(json_decode($answer, true)['data']);");
      return out.join("\n");
    },
    go(c, p, query, body) {
      const imports = ["fmt", "io", "log", "net/http", "os"]; if (query.length) imports.push("net/url"); if (body !== undefined) imports.push("strings");
      const out = ["package main", "", "import (", ...imports.sort().map((i) => `\t"${i}"`), ")", "", "func main() {", `\taddress := os.Getenv("${urlName(c)}")${p ? " + " + q(p) : ""}`];
      if (query.length) out.push("\tquery := url.Values{}", ...query.map(([k, v]) => `\tquery.Set(${q(k)}, ${q(v)})`), '\taddress += "?" + query.Encode()');
      if (body !== undefined) out.push("\tbody := strings.NewReader(" + goText(pretty(body)) + ")");
      out.push(`\trequest, err := http.NewRequest(${q(c.method)}, address, ${body !== undefined ? "body" : "nil"})`, "\tif err != nil {", "\t\tlog.Fatal(err)", "\t}", ...(c.noKey ? [] : [`\trequest.Header.Set("Authorization", "Bearer "+os.Getenv("${keyName(c)}"))`]), ...extra(c).map(([k, v]) => `\trequest.Header.Set(${q(k)}, ${q(v)})`));
      if (body !== undefined) out.push('\trequest.Header.Set("Content-Type", "application/json")');
      out.push("\tresponse, err := http.DefaultClient.Do(request)", "\tif err != nil {", "\t\tlog.Fatal(err)", "\t}", "\tdefer response.Body.Close()", "\tanswer, err := io.ReadAll(response.Body)", "\tif err != nil {", "\t\tlog.Fatal(err)", "\t}", "\tif response.StatusCode >= 400 {", '\t\tlog.Fatalf("HTTP %d %s", response.StatusCode, answer)', "\t}");
      out.push(...(c.binary ? ['\tif err := os.WriteFile("acceptance-evidence", answer, 0o600); err != nil {', "\t\tlog.Fatal(err)", "\t}", '\tfmt.Println("Saved", len(answer), "bytes")'] : ["\tfmt.Println(string(answer))"]), "}");
      return note(c, "//") + out.join("\n");
    },
    java(c, p, query, body) {
      const imports = ["java.net.URI", "java.net.http.HttpClient", "java.net.http.HttpRequest", "java.net.http.HttpResponse"];
      if (query.length) imports.push("java.net.URLEncoder", "java.nio.charset.StandardCharsets"); if (c.binary) imports.push("java.nio.file.Path");
      const out = ["// Java 17 or newer. Save as Main.java and run: java Main.java", ...imports.sort().map((i) => `import ${i};`), "", "public class Main {"];
      if (query.length) out.push("    static String encode(String value) {", "        return URLEncoder.encode(value, StandardCharsets.UTF_8);", "    }", "");
      out.push("    public static void main(String[] args) throws Exception {", `        String url = System.getenv("${urlName(c)}")${p ? " + " + q(p) : ""}` + query.map(([k, v], i) => `\n            + "${i ? "&" : "?"}${k}=" + encode(${q(v)})`).join("") + ";");
      if (body !== undefined) out.push("        String body = " + javaText(pretty(body), "            ") + ";");
      out.push("        HttpRequest request = HttpRequest.newBuilder(URI.create(url))", ...(c.noKey ? [] : [`            .header("Authorization", "Bearer " + System.getenv("${keyName(c)}"))`]), ...extra(c).map(([k, v]) => `            .header(${q(k)}, ${q(v)})`));
      if (body !== undefined) out.push('            .header("Content-Type", "application/json")');
      out.push(`            .method("${c.method}", ${body !== undefined ? "HttpRequest.BodyPublishers.ofString(body)" : "HttpRequest.BodyPublishers.noBody()"})`, "            .build();");
      const [type, handler] = c.binary ? ["Path", 'HttpResponse.BodyHandlers.ofFile(Path.of("acceptance-evidence"))'] : ["String", "HttpResponse.BodyHandlers.ofString()"];
      out.push(`        HttpResponse<${type}> response = HttpClient.newHttpClient()`, `            .send(request, ${handler});`, "        if (response.statusCode() >= 400) {", '            System.err.println("HTTP " + response.statusCode() + " " + response.body());', "            System.exit(1);", "        }", "        System.out.println(response.body());", "    }", "}");
      return note(c, "//") + out.join("\n");
    },
    ruby(c, p, query, body) {
      const out = ['require "net/http"', 'require "json"', "", `uri = URI(ENV.fetch("${urlName(c)}")${p ? " + " + rubyText(p) : ""})`];
      if (query.length) out.push("uri.query = URI.encode_www_form(" + query.map(([k, v]) => `${rubyText(k)} => ${rubyText(v)}`).join(", ") + ")");
      out.push(`request = Net::HTTP::${c.method[0] + c.method.slice(1).toLowerCase()}.new(uri)`, ...(c.noKey ? [] : [`request["Authorization"] = "Bearer #{ENV.fetch("${keyName(c)}")}"`]), ...extra(c).map(([k, v]) => `request[${q(k)}] = ${q(v)}`));
      if (body !== undefined) out.push('request["Content-Type"] = "application/json"', "request.body = JSON.generate(" + literal(body, "ruby") + ")");
      out.push("", 'response = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https") do |http|', "  http.request(request)", "end", 'abort "HTTP #{response.code} #{response.body}" if response.code.to_i >= 400');
      out.push(c.binary ? 'File.binwrite("acceptance-evidence", response.body)' : 'puts JSON.pretty_generate(JSON.parse(response.body)["data"])');
      return note(c, "#") + out.join("\n");
    },
  };

  function build(contract, language, input = {}) {
    if (!make[language]) throw new Error("Unknown language: " + language);
    const body = contract.method === "GET" ? undefined : input.body;
    return make[language](contract, pathOf(contract, input.path), pairs(input.query), body);
  }
  return { LANGUAGES, build, pathOf };
});
