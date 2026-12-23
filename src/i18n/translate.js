// Looks a key up in the chosen language, then in English, then returns the key itself.
// Placeholders like {name} are replaced from params.
export function translate(pack, fallback, key, params) {
  let text = (pack && pack[key]) || (fallback && fallback[key]) || key;
  if (params) {
    Object.keys(params).forEach((name) => {
      text = text.split(`{${name}}`).join(String(params[name]));
    });
  }
  return text;
}