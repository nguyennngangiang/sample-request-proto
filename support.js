/* support.js — minimal runtime shim for Claude ".dc" components.
 * Interprets <x-dc> / <sc-if> / <sc-for> / {{bindings}} and the
 * `class Component extends DCLogic` script block, so the .dc file
 * renders standalone in any modern browser. */
(function () {
  'use strict';

  // ---- Base component class the .dc script extends ----
  window.DCLogic = class DCLogic {
    setState(patch) {
      var next = (typeof patch === 'function') ? patch(this.state) : patch;
      this.state = Object.assign({}, this.state, next);
      if (this._rerender) this._rerender();
    }
  };

  // ---- Scope resolution ----
  // stack: array of frames (objects); innermost last. Returns undefined if missing.
  function resolve(path, stack) {
    var segs = String(path).trim().split('.');
    var first = segs[0];
    var val;
    var found = false;
    for (var i = stack.length - 1; i >= 0; i--) {
      var frame = stack[i];
      if (frame && Object.prototype.hasOwnProperty.call(frame, first)) {
        val = frame[first];
        found = true;
        break;
      }
    }
    if (!found) return undefined;
    for (var j = 1; j < segs.length; j++) {
      if (val == null) return undefined;
      val = val[segs[j]];
    }
    return val;
  }

  var BINDING = /\{\{([^}]*)\}\}/g;

  // Replace {{...}} inside a string with resolved values -> string.
  function interpolate(str, stack) {
    return str.replace(BINDING, function (_, expr) {
      var v = resolve(expr, stack);
      return (v == null) ? '' : String(v);
    });
  }

  // If the attribute value is exactly one binding, return the raw resolved value
  // (could be a function/array/bool); otherwise interpolate to a string.
  function evalAttr(value, stack) {
    var m = value.match(/^\s*\{\{([^}]*)\}\}\s*$/);
    if (m) return resolve(m[1], stack);
    return interpolate(value, stack);
  }

  // ---- Rendering ----
  // Returns an array of DOM nodes for the given template node.
  function processNode(node, stack) {
    // Text node
    if (node.nodeType === 3) {
      return [document.createTextNode(interpolate(node.nodeValue, stack))];
    }
    // Comment / other non-element
    if (node.nodeType !== 1) return [];

    var tag = node.tagName.toLowerCase();

    if (tag === 'helmet') return []; // handled once at mount

    if (tag === 'sc-if') {
      var cond = evalAttr(node.getAttribute('value') || '', stack);
      if (!cond) return [];
      return processChildren(node, stack);
    }

    if (tag === 'sc-for') {
      var list = evalAttr(node.getAttribute('list') || '', stack) || [];
      var as = node.getAttribute('as') || 'item';
      var out = [];
      for (var k = 0; k < list.length; k++) {
        var frame = {};
        frame[as] = list[k];
        frame['$index'] = k;
        stack.push(frame);
        out = out.concat(processChildren(node, stack));
        stack.pop();
      }
      return out;
    }

    // <x-dc> and any regular element: clone shallow, process attrs + children.
    var el = document.createElement(tag === 'x-dc' ? 'div' : tag);
    var attrs = node.attributes;
    var baseStyle = null;
    var hoverStyle = null;

    for (var a = 0; a < attrs.length; a++) {
      var name = attrs[a].name;
      var raw = attrs[a].value;

      if (name.indexOf('hint-') === 0) continue;
      if (name === 'as' || name === 'value' && tag === 'sc-if') continue;

      // Event handlers: onClick / onChange / etc.
      if (/^on[a-z]/i.test(name)) {
        var handler = evalAttr(raw, stack);
        if (typeof handler === 'function') {
          var evt = name.slice(2).toLowerCase();
          if (evt === 'change' &&
              /^(input|select|textarea)$/.test(tag)) evt = 'input';
          el.addEventListener(evt, handler);
        }
        continue;
      }

      if (name === 'style-hover') { hoverStyle = raw; continue; }
      if (name === 'style-after') { continue; } // pseudo decoration; skip

      if (name === 'value' && /^(input|textarea|select)$/.test(tag)) {
        var vv = evalAttr(raw, stack);
        el.value = (vv == null) ? '' : vv;
        el.setAttribute('value', el.value);
        continue;
      }

      var resolved = interpolate(raw, stack);
      if (name === 'style') baseStyle = resolved;
      el.setAttribute(name, resolved);
    }

    // Hover support
    if (hoverStyle != null) {
      var base = baseStyle || el.getAttribute('style') || '';
      var hov = base + ';' + hoverStyle;
      el.addEventListener('mouseenter', function () { this.setAttribute('style', hov); });
      el.addEventListener('mouseleave', function () { this.setAttribute('style', base); });
    }

    var kids = processChildren(node, stack);
    for (var c = 0; c < kids.length; c++) el.appendChild(kids[c]);
    return [el];
  }

  function processChildren(node, stack) {
    var out = [];
    var children = node.childNodes;
    for (var i = 0; i < children.length; i++) {
      out = out.concat(processNode(children[i], stack));
    }
    return out;
  }

  // ---- Mount ----
  function mount() {
    var xdc = document.querySelector('x-dc');
    if (!xdc) return;

    // Inject helmet <link>/<style> into <head> once.
    var helmet = xdc.querySelector('helmet');
    if (helmet) {
      var picks = helmet.querySelectorAll('link, style');
      for (var i = 0; i < picks.length; i++) {
        document.head.appendChild(picks[i].cloneNode(true));
      }
    }

    // Build the component from the text/x-dc script.
    var scriptEl = document.querySelector('script[type="text/x-dc"]');
    if (!scriptEl) return;
    var Component;
    try {
      Component = new Function('DCLogic', scriptEl.textContent + '\nreturn Component;')(window.DCLogic);
    } catch (e) {
      console.error('Failed to build component:', e);
      return;
    }
    var inst = new Component();

    // Capture template = children of <x-dc> minus <helmet>.
    var template = [];
    for (var n = 0; n < xdc.childNodes.length; n++) {
      var ch = xdc.childNodes[n];
      if (ch.nodeType === 1 && ch.tagName.toLowerCase() === 'helmet') continue;
      template.push(ch.cloneNode(true));
    }

    function render() {
      var vals;
      try {
        vals = inst.renderVals();
      } catch (e) {
        console.error('renderVals() threw:', e);
        return;
      }

      // Preserve input focus/caret across full re-render.
      var active = document.activeElement;
      var focusInfo = null;
      if (active && active.tagName === 'INPUT' && xdc.contains(active)) {
        focusInfo = {
          placeholder: active.getAttribute('placeholder'),
          start: active.selectionStart,
          end: active.selectionEnd
        };
      }

      xdc.textContent = '';
      var stack = [vals];
      for (var t = 0; t < template.length; t++) {
        var nodes = processNode(template[t], stack);
        for (var m = 0; m < nodes.length; m++) xdc.appendChild(nodes[m]);
      }

      if (focusInfo) {
        var sel = focusInfo.placeholder
          ? xdc.querySelector('input[placeholder="' + focusInfo.placeholder + '"]')
          : xdc.querySelector('input');
        if (sel) {
          sel.focus();
          try { sel.setSelectionRange(focusInfo.start, focusInfo.end); } catch (e) {}
        }
      }
    }

    inst._rerender = render;
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
