(function() {
	var Le = (e, r) => () => (r || (e((r = { exports: {} }).exports, r, r.exports), e = null), r.exports), Me = Le(((e) => {
		function r(b, T, h) {
			if (h === void 0 && (h = Array.prototype), b && typeof h.find == "function") return h.find.call(b, T);
			for (var N = 0; N < b.length; N++) if (Object.prototype.hasOwnProperty.call(b, N)) {
				var L = b[N];
				if (T.call(void 0, L, N, b)) return L;
			}
		}
		function t(b, T) {
			return T === void 0 && (T = Object), T && typeof T.freeze == "function" ? T.freeze(b) : b;
		}
		function n(b, T) {
			if (b === null || typeof b != "object") throw new TypeError("target is not an object");
			for (var h in T) Object.prototype.hasOwnProperty.call(T, h) && (b[h] = T[h]);
			return b;
		}
		var a = t({
			HTML: "text/html",
			isHTML: function(b) {
				return b === a.HTML;
			},
			XML_APPLICATION: "application/xml",
			XML_TEXT: "text/xml",
			XML_XHTML_APPLICATION: "application/xhtml+xml",
			XML_SVG_IMAGE: "image/svg+xml"
		}), l = t({
			HTML: "http://www.w3.org/1999/xhtml",
			isHTML: function(b) {
				return b === l.HTML;
			},
			SVG: "http://www.w3.org/2000/svg",
			XML: "http://www.w3.org/XML/1998/namespace",
			XMLNS: "http://www.w3.org/2000/xmlns/"
		}), s = /[A-Z_a-z\xC0-\xD6\xD8-\xF6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/, p = new RegExp("[\\-\\.0-9" + s.source.slice(1, -1) + "\\u00B7\\u0300-\\u036F\\u203F-\\u2040]"), v = new RegExp("^" + s.source + p.source + "*(?::" + s.source + p.source + "*)?$");
		e.assign = n, e.find = r, e.freeze = t, e.MIME_TYPE = a, e.NAMESPACE = l, e.nameStartChar = s, e.nameChar = p, e.tagNamePattern = v;
	})), jr = Le(((e) => {
		var r = Me(), t = r.find, n = r.NAMESPACE, a = r.tagNamePattern;
		function l(i) {
			return i !== "";
		}
		function s(i) {
			return i ? i.split(/[\t\n\f\r ]+/).filter(l) : [];
		}
		function p(i, o) {
			return i.hasOwnProperty(o) || (i[o] = !0), i;
		}
		function v(i) {
			if (!i) return [];
			var o = s(i);
			return Object.keys(o.reduce(p, {}));
		}
		function b(i) {
			return function(o) {
				return i && i.indexOf(o) !== -1;
			};
		}
		function T(i, o) {
			for (var u in i) Object.prototype.hasOwnProperty.call(i, u) && (o[u] = i[u]);
		}
		function h(i, o) {
			var u = i.prototype;
			if (!(u instanceof o)) {
				let d = function() {};
				d.prototype = o.prototype, d = new d(), T(u, d), i.prototype = u = d;
			}
			u.constructor != i && (typeof i != "function" && console.error("unknown Class:" + i), u.constructor = i);
		}
		var N = {}, L = N.ELEMENT_NODE = 1, j = N.ATTRIBUTE_NODE = 2, H = N.TEXT_NODE = 3, M = N.CDATA_SECTION_NODE = 4, g = N.ENTITY_REFERENCE_NODE = 5, C = N.ENTITY_NODE = 6, _ = N.PROCESSING_INSTRUCTION_NODE = 7, P = N.COMMENT_NODE = 8, V = N.DOCUMENT_NODE = 9, U = N.DOCUMENT_TYPE_NODE = 10, $ = N.DOCUMENT_FRAGMENT_NODE = 11, f = N.NOTATION_NODE = 12, m = {}, w = {};
		m.INDEX_SIZE_ERR = (w[1] = "Index size error", 1), m.DOMSTRING_SIZE_ERR = (w[2] = "DOMString size error", 2);
		var S = m.HIERARCHY_REQUEST_ERR = (w[3] = "Hierarchy request error", 3);
		m.WRONG_DOCUMENT_ERR = (w[4] = "Wrong document", 4);
		var A = m.INVALID_CHARACTER_ERR = (w[5] = "Invalid character", 5);
		m.NO_DATA_ALLOWED_ERR = (w[6] = "No data allowed", 6), m.NO_MODIFICATION_ALLOWED_ERR = (w[7] = "No modification allowed", 7);
		var I = m.NOT_FOUND_ERR = (w[8] = "Not found", 8);
		m.NOT_SUPPORTED_ERR = (w[9] = "Not supported", 9);
		var q = m.INUSE_ATTRIBUTE_ERR = (w[10] = "Attribute in use", 10), k = m.INVALID_STATE_ERR = (w[11] = "Invalid state", 11);
		m.SYNTAX_ERR = (w[12] = "Syntax error", 12), m.INVALID_MODIFICATION_ERR = (w[13] = "Invalid modification", 13), m.NAMESPACE_ERR = (w[14] = "Invalid namespace", 14), m.INVALID_ACCESS_ERR = (w[15] = "Invalid access", 15);
		function E(i, o) {
			if (o instanceof Error) var u = o;
			else u = this, Error.call(this, w[i]), this.message = w[i], Error.captureStackTrace && Error.captureStackTrace(this, E);
			return u.code = i, o && (this.message = this.message + ": " + o), u;
		}
		E.prototype = Error.prototype, T(m, E);
		function D() {}
		D.prototype = {
			length: 0,
			item: function(i) {
				return i >= 0 && i < this.length ? this[i] : null;
			},
			toString: function(i, o, u) {
				for (var c = !!u && !!u.requireWellFormed, d = [], O = 0; O < this.length; O++) kr(this[O], d, i, o, null, c);
				return d.join("");
			},
			filter: function(i) {
				return Array.prototype.filter.call(this, i);
			},
			indexOf: function(i) {
				return Array.prototype.indexOf.call(this, i);
			}
		};
		function x(i, o) {
			this._node = i, this._refresh = o, F(this);
		}
		function F(i) {
			var o = i._node._inc || i._node.ownerDocument._inc;
			if (i._inc !== o) {
				var u = i._refresh(i._node);
				if ($t(i, "length", u.length), !i.$$length || u.length < i.$$length) for (var c = u.length; c in i; c++) Object.prototype.hasOwnProperty.call(i, c) && delete i[c];
				T(u, i), i._inc = o;
			}
		}
		x.prototype.item = function(i) {
			return F(this), this[i] || null;
		}, h(x, D);
		function z() {
			this._nameIndex = Object.create(null);
		}
		function re(i, o) {
			for (var u = i.length; u--;) if (i[u] === o) return u;
		}
		function ye(i, o) {
			i._nameIndex[o.nodeName] = o;
		}
		function Z(i, o) {
			i._nameIndex[o.nodeName] === o && delete i._nameIndex[o.nodeName];
		}
		function Y(i, o, u, c) {
			if (c ? (o[re(o, c)] = u, Z(o, c)) : o[o.length++] = u, ye(o, u), i) {
				u.ownerElement = i;
				var d = i.ownerDocument;
				d && (c && we(d, i, c), Q(d, i, u));
			}
		}
		function fe(i, o, u) {
			var c = re(o, u);
			if (c >= 0) {
				for (var d = o.length - 1; c < d;) o[c] = o[++c];
				if (o.length = d, Z(o, u), i) {
					var O = i.ownerDocument;
					O && (we(O, i, u), u.ownerElement = null);
				}
			} else throw new E(I, /* @__PURE__ */ new Error(i.tagName + "@" + u));
		}
		z.prototype = {
			length: 0,
			item: D.prototype.item,
			getNamedItem: function(i) {
				for (var o = this.length; o--;) {
					var u = this[o];
					if (u.nodeName == i) return u;
				}
			},
			setNamedItem: function(i) {
				var o = i.ownerElement;
				if (o && o != this._ownerElement) throw new E(q);
				var u = this._nameIndex[i.nodeName];
				return Y(this._ownerElement, this, i, u), u;
			},
			setNamedItemNS: function(i) {
				var o = i.ownerElement, u;
				if (o && o != this._ownerElement) throw new E(q);
				return u = this.getNamedItemNS(i.namespaceURI, i.localName), Y(this._ownerElement, this, i, u), u;
			},
			removeNamedItem: function(i) {
				var o = this.getNamedItem(i);
				return fe(this._ownerElement, this, o), o;
			},
			removeNamedItemNS: function(i, o) {
				var u = this.getNamedItemNS(i, o);
				return fe(this._ownerElement, this, u), u;
			},
			getNamedItemNS: function(i, o) {
				for (var u = this.length; u--;) {
					var c = this[u];
					if (c.localName == o && c.namespaceURI == i) return c;
				}
				return null;
			}
		};
		function be() {}
		be.prototype = {
			hasFeature: function(i, o) {
				return !0;
			},
			createDocument: function(i, o, u) {
				var c = new me();
				if (c.implementation = this, c.childNodes = new D(), c.doctype = u || null, u && c.appendChild(u), o) {
					var d = c.createElementNS(i, o);
					c.appendChild(d);
				}
				return c;
			},
			createDocumentType: function(i, o, u) {
				var c = new cr();
				return c.name = i, c.nodeName = i, c.publicId = o || "", c.systemId = u || "", c;
			}
		};
		function R() {}
		R.prototype = {
			firstChild: null,
			lastChild: null,
			previousSibling: null,
			nextSibling: null,
			attributes: null,
			parentNode: null,
			childNodes: null,
			ownerDocument: null,
			nodeValue: null,
			namespaceURI: null,
			prefix: null,
			localName: null,
			insertBefore: function(i, o) {
				return sr(this, i, o);
			},
			replaceChild: function(i, o) {
				sr(this, i, o, qt), o && this.removeChild(o);
			},
			removeChild: function(i) {
				return Ge(this, i);
			},
			appendChild: function(i) {
				return this.insertBefore(i, null);
			},
			hasChildNodes: function() {
				return this.firstChild != null;
			},
			cloneNode: function(i) {
				return Ft(this.ownerDocument || this, this, i);
			},
			normalize: function() {
				G(this, null, { enter: function(i) {
					for (var o = i.firstChild; o;) {
						var u = o.nextSibling;
						if (u !== null && u.nodeType === H && o.nodeType === H) {
							for (var c = [], d = u; d !== null && d.nodeType === H;) c.push(d.data), d = d.nextSibling;
							for (var O = o.nextSibling; O !== d;) {
								var y = O.nextSibling;
								O.parentNode = null, O.previousSibling = null, O.nextSibling = null, O = y;
							}
							o.nextSibling = d, d !== null ? d.previousSibling = o : i.lastChild = o, o.appendData(c.join("")), K(i.ownerDocument, i), o = d;
						} else o = u;
					}
					return !0;
				} });
			},
			isSupported: function(i, o) {
				return this.ownerDocument.implementation.hasFeature(i, o);
			},
			hasAttributes: function() {
				return this.attributes.length > 0;
			},
			lookupPrefix: function(i) {
				for (var o = this; o;) {
					var u = o._nsMap;
					if (u) {
						for (var c in u) if (Object.prototype.hasOwnProperty.call(u, c) && u[c] === i) return c;
					}
					o = o.nodeType == j ? o.ownerDocument : o.parentNode;
				}
				return null;
			},
			lookupNamespaceURI: function(i) {
				for (var o = this; o;) {
					var u = o._nsMap;
					if (u && Object.prototype.hasOwnProperty.call(u, i)) return u[i];
					o = o.nodeType == j ? o.ownerDocument : o.parentNode;
				}
				return null;
			},
			isDefaultNamespace: function(i) {
				return this.lookupPrefix(i) == null;
			}
		};
		function oe(i) {
			return i == "<" && "&lt;" || i == ">" && "&gt;" || i == "&" && "&amp;" || i == "\"" && "&quot;" || "&#" + i.charCodeAt() + ";";
		}
		T(N, R), T(N, R.prototype);
		function pe(i, o) {
			return G(i, null, { enter: function(u) {
				return o(u) ? G.STOP : !0;
			} }) === G.STOP;
		}
		function G(i, o, u) {
			for (var c = [{
				node: i,
				context: o,
				phase: G.ENTER
			}]; c.length > 0;) {
				var d = c.pop();
				if (d.phase === G.ENTER) {
					var O = u.enter(d.node, d.context);
					if (O === G.STOP) return G.STOP;
					if (c.push({
						node: d.node,
						context: O,
						phase: G.EXIT
					}), O == null) continue;
					for (var y = d.node.lastChild; y;) c.push({
						node: y,
						context: O,
						phase: G.ENTER
					}), y = y.previousSibling;
				} else u.exit && u.exit(d.node, d.context);
			}
		}
		G.STOP = Symbol("walkDOM.STOP"), G.ENTER = 0, G.EXIT = 1;
		function me() {
			this.ownerDocument = this;
		}
		function Q(i, o, u) {
			i && i._inc++, u.namespaceURI === n.XMLNS && (o._nsMap[u.prefix ? u.localName : ""] = u.value);
		}
		function we(i, o, u, c) {
			i && i._inc++, u.namespaceURI === n.XMLNS && delete o._nsMap[u.prefix ? u.localName : ""];
		}
		function K(i, o, u) {
			if (i && i._inc) {
				i._inc++;
				var c = o.childNodes;
				if (u) c[c.length++] = u;
				else {
					for (var d = o.firstChild, O = 0; d;) c[O++] = d, d = d.nextSibling;
					c.length = O, delete c[c.length];
				}
			}
		}
		function Ge(i, o) {
			var u = o.previousSibling, c = o.nextSibling;
			return u ? u.nextSibling = c : i.firstChild = c, c ? c.previousSibling = u : i.lastChild = u, o.parentNode = null, o.previousSibling = null, o.nextSibling = null, K(i.ownerDocument, i), o;
		}
		function xr(i) {
			return i && (i.nodeType === R.DOCUMENT_NODE || i.nodeType === R.DOCUMENT_FRAGMENT_NODE || i.nodeType === R.ELEMENT_NODE);
		}
		function Ze(i) {
			return i && (B(i) || te(i) || ce(i) || i.nodeType === R.DOCUMENT_FRAGMENT_NODE || i.nodeType === R.COMMENT_NODE || i.nodeType === R.PROCESSING_INSTRUCTION_NODE);
		}
		function ce(i) {
			return i && i.nodeType === R.DOCUMENT_TYPE_NODE;
		}
		function B(i) {
			return i && i.nodeType === R.ELEMENT_NODE;
		}
		function te(i) {
			return i && i.nodeType === R.TEXT_NODE;
		}
		function ur(i, o) {
			var u = i.childNodes || [];
			if (t(u, B) || ce(o)) return !1;
			var c = t(u, ce);
			return !(o && c && u.indexOf(c) > u.indexOf(o));
		}
		function Ct(i, o) {
			var u = i.childNodes || [];
			function c(O) {
				return B(O) && O !== o;
			}
			if (t(u, c)) return !1;
			var d = t(u, ce);
			return !(o && d && u.indexOf(d) > u.indexOf(o));
		}
		function Eo(i, o, u) {
			if (!xr(i)) throw new E(S, "Unexpected parent node type " + i.nodeType);
			if (u && u.parentNode !== i) throw new E(I, "child not in parent");
			if (!Ze(o) || ce(o) && i.nodeType !== R.DOCUMENT_NODE) throw new E(S, "Unexpected node type " + o.nodeType + " for parent node type " + i.nodeType);
		}
		function To(i, o, u) {
			var c = i.childNodes || [], d = o.childNodes || [];
			if (o.nodeType === R.DOCUMENT_FRAGMENT_NODE) {
				var O = d.filter(B);
				if (O.length > 1 || t(d, te)) throw new E(S, "More than one element or text in fragment");
				if (O.length === 1 && !ur(i, u)) throw new E(S, "Element in fragment can not be inserted before doctype");
			}
			if (B(o) && !ur(i, u)) throw new E(S, "Only one element can be added and only after doctype");
			if (ce(o)) {
				if (t(c, ce)) throw new E(S, "Only one doctype is allowed");
				var y = t(c, B);
				if (u && c.indexOf(y) < c.indexOf(u)) throw new E(S, "Doctype can only be inserted before an element");
				if (!u && y) throw new E(S, "Doctype can not be appended since element is present");
			}
		}
		function qt(i, o, u) {
			var c = i.childNodes || [], d = o.childNodes || [];
			if (o.nodeType === R.DOCUMENT_FRAGMENT_NODE) {
				var O = d.filter(B);
				if (O.length > 1 || t(d, te)) throw new E(S, "More than one element or text in fragment");
				if (O.length === 1 && !Ct(i, u)) throw new E(S, "Element in fragment can not be inserted before doctype");
			}
			if (B(o) && !Ct(i, u)) throw new E(S, "Only one element can be added and only after doctype");
			if (ce(o)) {
				let J = function(ne) {
					return ce(ne) && ne !== u;
				};
				if (t(c, J)) throw new E(S, "Only one doctype is allowed");
				var y = t(c, B);
				if (u && c.indexOf(y) < c.indexOf(u)) throw new E(S, "Doctype can only be inserted before an element");
			}
		}
		function sr(i, o, u, c) {
			Eo(i, o, u), i.nodeType === R.DOCUMENT_NODE && (c || To)(i, o, u);
			var d = o.parentNode;
			if (d && d.removeChild(o), o.nodeType === $) {
				var O = o.firstChild;
				if (O == null) return o;
				var y = o.lastChild;
			} else O = y = o;
			var W = u ? u.previousSibling : i.lastChild;
			O.previousSibling = W, y.nextSibling = u, W ? W.nextSibling = O : i.firstChild = O, u == null ? i.lastChild = y : u.previousSibling = y;
			do {
				O.parentNode = i;
				var J = i.ownerDocument || i;
				Ye(O, J);
			} while (O !== y && (O = O.nextSibling));
			return K(i.ownerDocument || i, i), o.nodeType == $ && (o.firstChild = o.lastChild = null), o;
		}
		function Ye(i, o) {
			if (i.ownerDocument !== o) {
				if (i.ownerDocument = o, i.nodeType === L && i.attributes) for (var u = 0; u < i.attributes.length; u++) {
					var c = i.attributes.item(u);
					c && (c.ownerDocument = o);
				}
				for (var d = i.firstChild; d;) Ye(d, o), d = d.nextSibling;
			}
		}
		function So(i, o) {
			return o.parentNode && o.parentNode.removeChild(o), o.parentNode = i, o.previousSibling = i.lastChild, o.nextSibling = null, o.previousSibling ? o.previousSibling.nextSibling = o : i.firstChild = o, i.lastChild = o, K(i.ownerDocument, i, o), Ye(o, i.ownerDocument || i), o;
		}
		me.prototype = {
			nodeName: "#document",
			nodeType: V,
			doctype: null,
			documentElement: null,
			_inc: 1,
			insertBefore: function(i, o) {
				if (i.nodeType == $) {
					for (var u = i.firstChild; u;) {
						var c = u.nextSibling;
						this.insertBefore(u, o), u = c;
					}
					return i;
				}
				return sr(this, i, o), Ye(i, this), this.documentElement === null && i.nodeType === L && (this.documentElement = i), i;
			},
			removeChild: function(i) {
				return this.documentElement == i && (this.documentElement = null), Ge(this, i);
			},
			replaceChild: function(i, o) {
				sr(this, i, o, qt), Ye(i, this), o && this.removeChild(o), B(i) && (this.documentElement = i);
			},
			importNode: function(i, o) {
				return No(this, i, o);
			},
			getElementById: function(i) {
				var o = null;
				return pe(this.documentElement, function(u) {
					if (u.nodeType == L && u.getAttribute("id") == i) return o = u, !0;
				}), o;
			},
			getElementsByClassName: function(i) {
				var o = v(i);
				return new x(this, function(u) {
					var c = [];
					return o.length > 0 && pe(u.documentElement, function(d) {
						if (d !== u && d.nodeType === L) {
							var O = d.getAttribute("class");
							if (O) {
								var y = i === O;
								if (!y) {
									var W = v(O);
									y = o.every(b(W));
								}
								y && c.push(d);
							}
						}
					}), c;
				});
			},
			createElement: function(i) {
				var o = new De();
				o.ownerDocument = this, o.nodeName = i, o.tagName = i, o.localName = i, o.childNodes = new D();
				var u = o.attributes = new z();
				return u._ownerElement = o, o;
			},
			createDocumentFragment: function() {
				var i = new fr();
				return i.ownerDocument = this, i.childNodes = new D(), i;
			},
			createTextNode: function(i) {
				var o = new Rr();
				return o.ownerDocument = this, o.appendData(i), o;
			},
			createComment: function(i) {
				var o = new Lr();
				return o.ownerDocument = this, o.appendData(i), o;
			},
			createCDATASection: function(i) {
				if (i.indexOf("]]>") !== -1) throw new E(A, "data contains \"]]>\"");
				var o = new Pr();
				return o.ownerDocument = this, o.appendData(i), o;
			},
			createProcessingInstruction: function(i, o) {
				var u = new qr();
				return u.ownerDocument = this, u.tagName = u.nodeName = u.target = i, u.nodeValue = u.data = o, u;
			},
			createAttribute: function(i) {
				var o = new lr();
				return o.ownerDocument = this, o.name = i, o.nodeName = i, o.localName = i, o.specified = !0, o;
			},
			createEntityReference: function(i) {
				if (!a.test(i)) throw new E(A, "not a valid xml name \"" + i + "\"");
				var o = new Cr();
				return o.ownerDocument = this, o.nodeName = i, o;
			},
			createElementNS: function(i, o) {
				var u = new De(), c = o.split(":"), d = u.attributes = new z();
				return u.childNodes = new D(), u.ownerDocument = this, u.nodeName = o, u.tagName = o, u.namespaceURI = i, c.length == 2 ? (u.prefix = c[0], u.localName = c[1]) : u.localName = o, d._ownerElement = u, u;
			},
			createAttributeNS: function(i, o) {
				var u = new lr(), c = o.split(":");
				return u.ownerDocument = this, u.nodeName = o, u.name = o, u.namespaceURI = i, u.specified = !0, c.length == 2 ? (u.prefix = c[0], u.localName = c[1]) : u.localName = o, u;
			}
		}, h(me, R);
		function De() {
			this._nsMap = {};
		}
		De.prototype = {
			nodeType: L,
			hasAttribute: function(i) {
				return this.getAttributeNode(i) != null;
			},
			getAttribute: function(i) {
				var o = this.getAttributeNode(i);
				return o && o.value || "";
			},
			getAttributeNode: function(i) {
				return this.attributes.getNamedItem(i);
			},
			setAttribute: function(i, o) {
				var u = this.ownerDocument.createAttribute(i);
				u.value = u.nodeValue = "" + o, this.setAttributeNode(u);
			},
			removeAttribute: function(i) {
				var o = this.getAttributeNode(i);
				o && this.removeAttributeNode(o);
			},
			appendChild: function(i) {
				return i.nodeType === $ ? this.insertBefore(i, null) : So(this, i);
			},
			setAttributeNode: function(i) {
				return this.attributes.setNamedItem(i);
			},
			setAttributeNodeNS: function(i) {
				return this.attributes.setNamedItemNS(i);
			},
			removeAttributeNode: function(i) {
				return this.attributes.removeNamedItem(i.nodeName);
			},
			removeAttributeNS: function(i, o) {
				var u = this.getAttributeNodeNS(i, o);
				u && this.removeAttributeNode(u);
			},
			hasAttributeNS: function(i, o) {
				return this.getAttributeNodeNS(i, o) != null;
			},
			getAttributeNS: function(i, o) {
				var u = this.getAttributeNodeNS(i, o);
				return u && u.value || "";
			},
			setAttributeNS: function(i, o, u) {
				var c = this.ownerDocument.createAttributeNS(i, o);
				c.value = c.nodeValue = "" + u, this.setAttributeNode(c);
			},
			getAttributeNodeNS: function(i, o) {
				return this.attributes.getNamedItemNS(i, o);
			},
			getElementsByTagName: function(i) {
				return new x(this, function(o) {
					var u = [];
					return pe(o, function(c) {
						c !== o && c.nodeType == L && (i === "*" || c.tagName == i) && u.push(c);
					}), u;
				});
			},
			getElementsByTagNameNS: function(i, o) {
				return new x(this, function(u) {
					var c = [];
					return pe(u, function(d) {
						d !== u && d.nodeType === L && (i === "*" || d.namespaceURI === i) && (o === "*" || d.localName == o) && c.push(d);
					}), c;
				});
			}
		}, me.prototype.getElementsByTagName = De.prototype.getElementsByTagName, me.prototype.getElementsByTagNameNS = De.prototype.getElementsByTagNameNS, h(De, R);
		function lr() {}
		lr.prototype.nodeType = j, h(lr, R);
		function We() {}
		We.prototype = {
			data: "",
			substringData: function(i, o) {
				return this.data.substring(i, i + o);
			},
			appendData: function(i) {
				i = this.data + i, this.nodeValue = this.data = i, this.length = i.length;
			},
			insertData: function(i, o) {
				this.replaceData(i, 0, o);
			},
			appendChild: function(i) {
				throw new Error(w[S]);
			},
			deleteData: function(i, o) {
				this.replaceData(i, o, "");
			},
			replaceData: function(i, o, u) {
				var c = this.data.substring(0, i), d = this.data.substring(i + o);
				u = c + u + d, this.nodeValue = this.data = u, this.length = u.length;
			}
		}, h(We, R);
		function Rr() {}
		Rr.prototype = {
			nodeName: "#text",
			nodeType: H,
			splitText: function(i) {
				var o = this.data, u = o.substring(i);
				o = o.substring(0, i), this.data = this.nodeValue = o, this.length = o.length;
				var c = this.ownerDocument.createTextNode(u);
				return this.parentNode && this.parentNode.insertBefore(c, this.nextSibling), c;
			}
		}, h(Rr, We);
		function Lr() {}
		Lr.prototype = {
			nodeName: "#comment",
			nodeType: P
		}, h(Lr, We);
		function Pr() {}
		Pr.prototype = {
			nodeName: "#cdata-section",
			nodeType: M
		}, h(Pr, We);
		function cr() {}
		cr.prototype.nodeType = U, h(cr, R);
		function kt() {}
		kt.prototype.nodeType = f, h(kt, R);
		function Mt() {}
		Mt.prototype.nodeType = C, h(Mt, R);
		function Cr() {}
		Cr.prototype.nodeType = g, h(Cr, R);
		function fr() {}
		fr.prototype.nodeName = "#document-fragment", fr.prototype.nodeType = $, h(fr, R);
		function qr() {}
		qr.prototype.nodeType = _, h(qr, R);
		function Ut() {}
		Ut.prototype.serializeToString = function(i, o, u, c) {
			return jt.call(i, o, u, c);
		}, R.prototype.toString = jt;
		function jt(i, o, u) {
			var c = !!u && !!u.requireWellFormed, d = [], O = this.nodeType == 9 && this.documentElement || this, y = O.prefix, W = O.namespaceURI;
			if (W && y == null) {
				var y = O.lookupPrefix(W);
				if (y == null) var J = [{
					namespace: W,
					prefix: null
				}];
			}
			return kr(this, d, i, o, J, c), d.join("");
		}
		function Vt(i, o, u) {
			var c = i.prefix || "", d = i.namespaceURI;
			if (!d || c === "xml" && d === n.XML || d === n.XMLNS) return !1;
			for (var O = u.length; O--;) {
				var y = u[O];
				if (y.prefix === c) return y.namespace !== d;
			}
			return !0;
		}
		function pr(i, o, u, c) {
			if (c && !a.test(o)) throw new E(k, "The attribute name \"" + o + "\" is not a valid XML QName");
			i.push(" ", o, "=\"", u.replace(/[<>&"\t\n\r]/g, oe), "\"");
		}
		function kr(i, o, u, c, d, O) {
			d || (d = []), G(i, {
				ns: d,
				isHTML: u
			}, {
				enter: function(y, W) {
					var J = W.ns, ne = W.isHTML;
					if (c) if (y = c(y), y) {
						if (typeof y == "string") return o.push(y), null;
					} else return null;
					switch (y.nodeType) {
						case L:
							var Ee = y.attributes, mr = Ee.length, Se = y.tagName;
							ne = n.isHTML(y.namespaceURI) || ne;
							var de = Se;
							if (!ne && !y.prefix && y.namespaceURI) {
								for (var hr, vr = 0; vr < Ee.length; vr++) if (Ee.item(vr).name === "xmlns") {
									hr = Ee.item(vr).value;
									break;
								}
								if (!hr) for (var _e = J.length - 1; _e >= 0; _e--) {
									var Ie = J[_e];
									if (Ie.prefix === "" && Ie.namespace === y.namespaceURI) {
										hr = Ie.namespace;
										break;
									}
								}
								if (hr !== y.namespaceURI) for (var _e = J.length - 1; _e >= 0; _e--) {
									var Ie = J[_e];
									if (Ie.namespace === y.namespaceURI) {
										Ie.prefix && (de = Ie.prefix + ":" + Se);
										break;
									}
								}
							}
							if (O && !a.test(de)) throw new E(k, "The element name \"" + de + "\" is not a valid XML QName");
							o.push("<", de);
							for (var Ne = J.slice(), xe = 0; xe < mr; xe++) {
								var he = Ee.item(xe);
								he.prefix == "xmlns" ? Ne.push({
									prefix: he.localName,
									namespace: he.value
								}) : he.nodeName == "xmlns" && Ne.push({
									prefix: "",
									namespace: he.value
								});
							}
							for (var xe = 0; xe < mr; xe++) {
								var he = Ee.item(xe);
								if (Vt(he, ne, Ne)) {
									var Mr = he.prefix || "", Ke = he.namespaceURI;
									pr(o, Mr ? "xmlns:" + Mr : "xmlns", Ke, O), Ne.push({
										prefix: Mr,
										namespace: Ke
									});
								}
								var Qe = c ? c(he) : he;
								Qe && (typeof Qe == "string" ? o.push(Qe) : pr(o, Qe.name, Qe.value, O));
							}
							if (Se === de && Vt(y, ne, Ne)) {
								var Ur = y.prefix || "", Ke = y.namespaceURI;
								pr(o, Ur ? "xmlns:" + Ur : "xmlns", Ke, O), Ne.push({
									prefix: Ur,
									namespace: Ke
								});
							}
							var Re = y.firstChild;
							if (Re || ne && !/^(?:meta|link|img|br|hr|input)$/i.test(Se)) {
								if (o.push(">"), ne && /^script$/i.test(Se)) {
									for (; Re;) Re.data ? o.push(Re.data) : kr(Re, o, ne, c, Ne.slice(), O), Re = Re.nextSibling;
									return o.push("</", Se, ">"), null;
								}
								return {
									ns: Ne,
									isHTML: ne,
									tag: de
								};
							} else return o.push("/>"), null;
						case V:
						case $: return {
							ns: J.slice(),
							isHTML: ne,
							tag: null
						};
						case j: return pr(o, y.name, y.value, O), null;
						case H: return o.push(y.data.replace(/[<&>]/g, oe)), null;
						case M:
							if (O && y.data.indexOf("]]>") !== -1) throw new E(k, "The CDATASection data contains \"]]>\"");
							return o.push("<![CDATA[", y.data.replace(/]]>/g, "]]]]><![CDATA[>"), "]]>"), null;
						case P:
							if (O && y.data.indexOf("-->") !== -1) throw new E(k, "The comment node data contains \"-->\"");
							return o.push("<!--", y.data, "-->"), null;
						case U:
							if (O) {
								if (!a.test(y.name)) throw new E(k, "The doctype name \"" + y.name + "\" is not a valid XML Name");
								if (y.publicId && !/^("[\x20\r\na-zA-Z0-9\-()+,.\/:=?;!*#@$_%']*"|'[\x20\r\na-zA-Z0-9\-()+,.\/:=?;!*#@$_%'"]*')$/.test(y.publicId)) throw new E(k, "DocumentType publicId is not a valid PubidLiteral");
								if (y.systemId && !/^("[^"]*"|'[^']*')$/.test(y.systemId)) throw new E(k, "DocumentType systemId is not a valid SystemLiteral");
								if (y.internalSubset && y.internalSubset.indexOf("]>") !== -1) throw new E(k, "DocumentType internalSubset contains \"]>\"");
							}
							var Bt = y.publicId, ke = y.systemId;
							if (o.push("<!DOCTYPE ", y.name), Bt) o.push(" PUBLIC ", Bt), ke && ke != "." && o.push(" ", ke), o.push(">");
							else if (ke && ke != ".") o.push(" SYSTEM ", ke, ">");
							else {
								var Ht = y.internalSubset;
								Ht && o.push(" [", Ht, "]"), o.push(">");
							}
							return null;
						case _:
							if (O) {
								if (!a.test(y.target) || y.target.indexOf(":") !== -1 || y.target.toLowerCase() === "xml") throw new E(k, "The processing instruction target \"" + y.target + "\" is not a valid XML NCName or is reserved");
								if (y.data.indexOf("?>") !== -1) throw new E(k, "The ProcessingInstruction data contains \"?>\"");
							}
							return o.push("<?", y.target, " ", y.data, "?>"), null;
						case g:
							if (O && !a.test(y.nodeName)) throw new E(k, "The entity reference name \"" + y.nodeName + "\" is not a valid XML Name");
							return o.push("&", y.nodeName, ";"), null;
						default: return o.push("??", y.nodeName), null;
					}
				},
				exit: function(y, W) {
					W && W.tag && o.push("</", W.tag, ">");
				}
			});
		}
		function No(i, o, u) {
			var c;
			return G(o, null, { enter: function(d, O) {
				var y = d.cloneNode(!1);
				return y.ownerDocument = i, y.parentNode = null, O === null ? c = y : O.appendChild(y), d.nodeType === j || u ? y : null;
			} }), c;
		}
		function Ft(i, o, u) {
			var c;
			return G(o, null, { enter: function(d, O) {
				var y = new d.constructor();
				for (var W in d) if (Object.prototype.hasOwnProperty.call(d, W)) {
					var J = d[W];
					typeof J != "object" && J != y[W] && (y[W] = J);
				}
				d.childNodes && (y.childNodes = new D()), y.ownerDocument = i;
				var ne = u;
				switch (y.nodeType) {
					case L:
						var Ee = d.attributes, mr = y.attributes = new z(), Se = Ee.length;
						mr._ownerElement = y;
						for (var de = 0; de < Se; de++) y.setAttributeNode(Ft(i, Ee.item(de), !0));
						break;
					case j: ne = !0;
				}
				return O !== null ? O.appendChild(y) : c = y, ne ? y : null;
			} }), c;
		}
		function $t(i, o, u) {
			i[o] = u;
		}
		try {
			Object.defineProperty && (Object.defineProperty(x.prototype, "length", { get: function() {
				return F(this), this.$$length;
			} }), Object.defineProperty(R.prototype, "textContent", {
				get: function() {
					if (this.nodeType === L || this.nodeType === $) {
						var i = [];
						return G(this, null, { enter: function(o) {
							if (o.nodeType === L || o.nodeType === $) return !0;
							if (o.nodeType === _ || o.nodeType === P) return null;
							i.push(o.nodeValue);
						} }), i.join("");
					}
					return this.nodeValue;
				},
				set: function(i) {
					switch (this.nodeType) {
						case L:
						case $:
							for (; this.firstChild;) this.removeChild(this.firstChild);
							(i || String(i)) && this.appendChild(this.ownerDocument.createTextNode(i));
							break;
						default: this.data = i, this.value = i, this.nodeValue = i;
					}
				}
			}), $t = function(i, o, u) {
				i["$$" + o] = u;
			});
		} catch {}
		e.DocumentType = cr, e.DOMException = E, e.DOMImplementation = be, e.Element = De, e.Node = R, e.NodeList = D, e.walkDOM = G, e.XMLSerializer = Ut;
	})), zt = Le(((e) => {
		var r = Me().freeze;
		e.XML_ENTITIES = r({
			amp: "&",
			apos: "'",
			gt: ">",
			lt: "<",
			quot: "\""
		}), e.HTML_ENTITIES = r({
			Aacute: "Á",
			aacute: "á",
			Abreve: "Ă",
			abreve: "ă",
			ac: "∾",
			acd: "∿",
			acE: "∾̳",
			Acirc: "Â",
			acirc: "â",
			acute: "´",
			Acy: "А",
			acy: "а",
			AElig: "Æ",
			aelig: "æ",
			af: "⁡",
			Afr: "𝔄",
			afr: "𝔞",
			Agrave: "À",
			agrave: "à",
			alefsym: "ℵ",
			aleph: "ℵ",
			Alpha: "Α",
			alpha: "α",
			Amacr: "Ā",
			amacr: "ā",
			amalg: "⨿",
			AMP: "&",
			amp: "&",
			And: "⩓",
			and: "∧",
			andand: "⩕",
			andd: "⩜",
			andslope: "⩘",
			andv: "⩚",
			ang: "∠",
			ange: "⦤",
			angle: "∠",
			angmsd: "∡",
			angmsdaa: "⦨",
			angmsdab: "⦩",
			angmsdac: "⦪",
			angmsdad: "⦫",
			angmsdae: "⦬",
			angmsdaf: "⦭",
			angmsdag: "⦮",
			angmsdah: "⦯",
			angrt: "∟",
			angrtvb: "⊾",
			angrtvbd: "⦝",
			angsph: "∢",
			angst: "Å",
			angzarr: "⍼",
			Aogon: "Ą",
			aogon: "ą",
			Aopf: "𝔸",
			aopf: "𝕒",
			ap: "≈",
			apacir: "⩯",
			apE: "⩰",
			ape: "≊",
			apid: "≋",
			apos: "'",
			ApplyFunction: "⁡",
			approx: "≈",
			approxeq: "≊",
			Aring: "Å",
			aring: "å",
			Ascr: "𝒜",
			ascr: "𝒶",
			Assign: "≔",
			ast: "*",
			asymp: "≈",
			asympeq: "≍",
			Atilde: "Ã",
			atilde: "ã",
			Auml: "Ä",
			auml: "ä",
			awconint: "∳",
			awint: "⨑",
			backcong: "≌",
			backepsilon: "϶",
			backprime: "‵",
			backsim: "∽",
			backsimeq: "⋍",
			Backslash: "∖",
			Barv: "⫧",
			barvee: "⊽",
			Barwed: "⌆",
			barwed: "⌅",
			barwedge: "⌅",
			bbrk: "⎵",
			bbrktbrk: "⎶",
			bcong: "≌",
			Bcy: "Б",
			bcy: "б",
			bdquo: "„",
			becaus: "∵",
			Because: "∵",
			because: "∵",
			bemptyv: "⦰",
			bepsi: "϶",
			bernou: "ℬ",
			Bernoullis: "ℬ",
			Beta: "Β",
			beta: "β",
			beth: "ℶ",
			between: "≬",
			Bfr: "𝔅",
			bfr: "𝔟",
			bigcap: "⋂",
			bigcirc: "◯",
			bigcup: "⋃",
			bigodot: "⨀",
			bigoplus: "⨁",
			bigotimes: "⨂",
			bigsqcup: "⨆",
			bigstar: "★",
			bigtriangledown: "▽",
			bigtriangleup: "△",
			biguplus: "⨄",
			bigvee: "⋁",
			bigwedge: "⋀",
			bkarow: "⤍",
			blacklozenge: "⧫",
			blacksquare: "▪",
			blacktriangle: "▴",
			blacktriangledown: "▾",
			blacktriangleleft: "◂",
			blacktriangleright: "▸",
			blank: "␣",
			blk12: "▒",
			blk14: "░",
			blk34: "▓",
			block: "█",
			bne: "=⃥",
			bnequiv: "≡⃥",
			bNot: "⫭",
			bnot: "⌐",
			Bopf: "𝔹",
			bopf: "𝕓",
			bot: "⊥",
			bottom: "⊥",
			bowtie: "⋈",
			boxbox: "⧉",
			boxDL: "╗",
			boxDl: "╖",
			boxdL: "╕",
			boxdl: "┐",
			boxDR: "╔",
			boxDr: "╓",
			boxdR: "╒",
			boxdr: "┌",
			boxH: "═",
			boxh: "─",
			boxHD: "╦",
			boxHd: "╤",
			boxhD: "╥",
			boxhd: "┬",
			boxHU: "╩",
			boxHu: "╧",
			boxhU: "╨",
			boxhu: "┴",
			boxminus: "⊟",
			boxplus: "⊞",
			boxtimes: "⊠",
			boxUL: "╝",
			boxUl: "╜",
			boxuL: "╛",
			boxul: "┘",
			boxUR: "╚",
			boxUr: "╙",
			boxuR: "╘",
			boxur: "└",
			boxV: "║",
			boxv: "│",
			boxVH: "╬",
			boxVh: "╫",
			boxvH: "╪",
			boxvh: "┼",
			boxVL: "╣",
			boxVl: "╢",
			boxvL: "╡",
			boxvl: "┤",
			boxVR: "╠",
			boxVr: "╟",
			boxvR: "╞",
			boxvr: "├",
			bprime: "‵",
			Breve: "˘",
			breve: "˘",
			brvbar: "¦",
			Bscr: "ℬ",
			bscr: "𝒷",
			bsemi: "⁏",
			bsim: "∽",
			bsime: "⋍",
			bsol: "\\",
			bsolb: "⧅",
			bsolhsub: "⟈",
			bull: "•",
			bullet: "•",
			bump: "≎",
			bumpE: "⪮",
			bumpe: "≏",
			Bumpeq: "≎",
			bumpeq: "≏",
			Cacute: "Ć",
			cacute: "ć",
			Cap: "⋒",
			cap: "∩",
			capand: "⩄",
			capbrcup: "⩉",
			capcap: "⩋",
			capcup: "⩇",
			capdot: "⩀",
			CapitalDifferentialD: "ⅅ",
			caps: "∩︀",
			caret: "⁁",
			caron: "ˇ",
			Cayleys: "ℭ",
			ccaps: "⩍",
			Ccaron: "Č",
			ccaron: "č",
			Ccedil: "Ç",
			ccedil: "ç",
			Ccirc: "Ĉ",
			ccirc: "ĉ",
			Cconint: "∰",
			ccups: "⩌",
			ccupssm: "⩐",
			Cdot: "Ċ",
			cdot: "ċ",
			cedil: "¸",
			Cedilla: "¸",
			cemptyv: "⦲",
			cent: "¢",
			CenterDot: "·",
			centerdot: "·",
			Cfr: "ℭ",
			cfr: "𝔠",
			CHcy: "Ч",
			chcy: "ч",
			check: "✓",
			checkmark: "✓",
			Chi: "Χ",
			chi: "χ",
			cir: "○",
			circ: "ˆ",
			circeq: "≗",
			circlearrowleft: "↺",
			circlearrowright: "↻",
			circledast: "⊛",
			circledcirc: "⊚",
			circleddash: "⊝",
			CircleDot: "⊙",
			circledR: "®",
			circledS: "Ⓢ",
			CircleMinus: "⊖",
			CirclePlus: "⊕",
			CircleTimes: "⊗",
			cirE: "⧃",
			cire: "≗",
			cirfnint: "⨐",
			cirmid: "⫯",
			cirscir: "⧂",
			ClockwiseContourIntegral: "∲",
			CloseCurlyDoubleQuote: "”",
			CloseCurlyQuote: "’",
			clubs: "♣",
			clubsuit: "♣",
			Colon: "∷",
			colon: ":",
			Colone: "⩴",
			colone: "≔",
			coloneq: "≔",
			comma: ",",
			commat: "@",
			comp: "∁",
			compfn: "∘",
			complement: "∁",
			complexes: "ℂ",
			cong: "≅",
			congdot: "⩭",
			Congruent: "≡",
			Conint: "∯",
			conint: "∮",
			ContourIntegral: "∮",
			Copf: "ℂ",
			copf: "𝕔",
			coprod: "∐",
			Coproduct: "∐",
			COPY: "©",
			copy: "©",
			copysr: "℗",
			CounterClockwiseContourIntegral: "∳",
			crarr: "↵",
			Cross: "⨯",
			cross: "✗",
			Cscr: "𝒞",
			cscr: "𝒸",
			csub: "⫏",
			csube: "⫑",
			csup: "⫐",
			csupe: "⫒",
			ctdot: "⋯",
			cudarrl: "⤸",
			cudarrr: "⤵",
			cuepr: "⋞",
			cuesc: "⋟",
			cularr: "↶",
			cularrp: "⤽",
			Cup: "⋓",
			cup: "∪",
			cupbrcap: "⩈",
			CupCap: "≍",
			cupcap: "⩆",
			cupcup: "⩊",
			cupdot: "⊍",
			cupor: "⩅",
			cups: "∪︀",
			curarr: "↷",
			curarrm: "⤼",
			curlyeqprec: "⋞",
			curlyeqsucc: "⋟",
			curlyvee: "⋎",
			curlywedge: "⋏",
			curren: "¤",
			curvearrowleft: "↶",
			curvearrowright: "↷",
			cuvee: "⋎",
			cuwed: "⋏",
			cwconint: "∲",
			cwint: "∱",
			cylcty: "⌭",
			Dagger: "‡",
			dagger: "†",
			daleth: "ℸ",
			Darr: "↡",
			dArr: "⇓",
			darr: "↓",
			dash: "‐",
			Dashv: "⫤",
			dashv: "⊣",
			dbkarow: "⤏",
			dblac: "˝",
			Dcaron: "Ď",
			dcaron: "ď",
			Dcy: "Д",
			dcy: "д",
			DD: "ⅅ",
			dd: "ⅆ",
			ddagger: "‡",
			ddarr: "⇊",
			DDotrahd: "⤑",
			ddotseq: "⩷",
			deg: "°",
			Del: "∇",
			Delta: "Δ",
			delta: "δ",
			demptyv: "⦱",
			dfisht: "⥿",
			Dfr: "𝔇",
			dfr: "𝔡",
			dHar: "⥥",
			dharl: "⇃",
			dharr: "⇂",
			DiacriticalAcute: "´",
			DiacriticalDot: "˙",
			DiacriticalDoubleAcute: "˝",
			DiacriticalGrave: "`",
			DiacriticalTilde: "˜",
			diam: "⋄",
			Diamond: "⋄",
			diamond: "⋄",
			diamondsuit: "♦",
			diams: "♦",
			die: "¨",
			DifferentialD: "ⅆ",
			digamma: "ϝ",
			disin: "⋲",
			div: "÷",
			divide: "÷",
			divideontimes: "⋇",
			divonx: "⋇",
			DJcy: "Ђ",
			djcy: "ђ",
			dlcorn: "⌞",
			dlcrop: "⌍",
			dollar: "$",
			Dopf: "𝔻",
			dopf: "𝕕",
			Dot: "¨",
			dot: "˙",
			DotDot: "⃜",
			doteq: "≐",
			doteqdot: "≑",
			DotEqual: "≐",
			dotminus: "∸",
			dotplus: "∔",
			dotsquare: "⊡",
			doublebarwedge: "⌆",
			DoubleContourIntegral: "∯",
			DoubleDot: "¨",
			DoubleDownArrow: "⇓",
			DoubleLeftArrow: "⇐",
			DoubleLeftRightArrow: "⇔",
			DoubleLeftTee: "⫤",
			DoubleLongLeftArrow: "⟸",
			DoubleLongLeftRightArrow: "⟺",
			DoubleLongRightArrow: "⟹",
			DoubleRightArrow: "⇒",
			DoubleRightTee: "⊨",
			DoubleUpArrow: "⇑",
			DoubleUpDownArrow: "⇕",
			DoubleVerticalBar: "∥",
			DownArrow: "↓",
			Downarrow: "⇓",
			downarrow: "↓",
			DownArrowBar: "⤓",
			DownArrowUpArrow: "⇵",
			DownBreve: "̑",
			downdownarrows: "⇊",
			downharpoonleft: "⇃",
			downharpoonright: "⇂",
			DownLeftRightVector: "⥐",
			DownLeftTeeVector: "⥞",
			DownLeftVector: "↽",
			DownLeftVectorBar: "⥖",
			DownRightTeeVector: "⥟",
			DownRightVector: "⇁",
			DownRightVectorBar: "⥗",
			DownTee: "⊤",
			DownTeeArrow: "↧",
			drbkarow: "⤐",
			drcorn: "⌟",
			drcrop: "⌌",
			Dscr: "𝒟",
			dscr: "𝒹",
			DScy: "Ѕ",
			dscy: "ѕ",
			dsol: "⧶",
			Dstrok: "Đ",
			dstrok: "đ",
			dtdot: "⋱",
			dtri: "▿",
			dtrif: "▾",
			duarr: "⇵",
			duhar: "⥯",
			dwangle: "⦦",
			DZcy: "Џ",
			dzcy: "џ",
			dzigrarr: "⟿",
			Eacute: "É",
			eacute: "é",
			easter: "⩮",
			Ecaron: "Ě",
			ecaron: "ě",
			ecir: "≖",
			Ecirc: "Ê",
			ecirc: "ê",
			ecolon: "≕",
			Ecy: "Э",
			ecy: "э",
			eDDot: "⩷",
			Edot: "Ė",
			eDot: "≑",
			edot: "ė",
			ee: "ⅇ",
			efDot: "≒",
			Efr: "𝔈",
			efr: "𝔢",
			eg: "⪚",
			Egrave: "È",
			egrave: "è",
			egs: "⪖",
			egsdot: "⪘",
			el: "⪙",
			Element: "∈",
			elinters: "⏧",
			ell: "ℓ",
			els: "⪕",
			elsdot: "⪗",
			Emacr: "Ē",
			emacr: "ē",
			empty: "∅",
			emptyset: "∅",
			EmptySmallSquare: "◻",
			emptyv: "∅",
			EmptyVerySmallSquare: "▫",
			emsp: " ",
			emsp13: " ",
			emsp14: " ",
			ENG: "Ŋ",
			eng: "ŋ",
			ensp: " ",
			Eogon: "Ę",
			eogon: "ę",
			Eopf: "𝔼",
			eopf: "𝕖",
			epar: "⋕",
			eparsl: "⧣",
			eplus: "⩱",
			epsi: "ε",
			Epsilon: "Ε",
			epsilon: "ε",
			epsiv: "ϵ",
			eqcirc: "≖",
			eqcolon: "≕",
			eqsim: "≂",
			eqslantgtr: "⪖",
			eqslantless: "⪕",
			Equal: "⩵",
			equals: "=",
			EqualTilde: "≂",
			equest: "≟",
			Equilibrium: "⇌",
			equiv: "≡",
			equivDD: "⩸",
			eqvparsl: "⧥",
			erarr: "⥱",
			erDot: "≓",
			Escr: "ℰ",
			escr: "ℯ",
			esdot: "≐",
			Esim: "⩳",
			esim: "≂",
			Eta: "Η",
			eta: "η",
			ETH: "Ð",
			eth: "ð",
			Euml: "Ë",
			euml: "ë",
			euro: "€",
			excl: "!",
			exist: "∃",
			Exists: "∃",
			expectation: "ℰ",
			ExponentialE: "ⅇ",
			exponentiale: "ⅇ",
			fallingdotseq: "≒",
			Fcy: "Ф",
			fcy: "ф",
			female: "♀",
			ffilig: "ﬃ",
			fflig: "ﬀ",
			ffllig: "ﬄ",
			Ffr: "𝔉",
			ffr: "𝔣",
			filig: "ﬁ",
			FilledSmallSquare: "◼",
			FilledVerySmallSquare: "▪",
			fjlig: "fj",
			flat: "♭",
			fllig: "ﬂ",
			fltns: "▱",
			fnof: "ƒ",
			Fopf: "𝔽",
			fopf: "𝕗",
			ForAll: "∀",
			forall: "∀",
			fork: "⋔",
			forkv: "⫙",
			Fouriertrf: "ℱ",
			fpartint: "⨍",
			frac12: "½",
			frac13: "⅓",
			frac14: "¼",
			frac15: "⅕",
			frac16: "⅙",
			frac18: "⅛",
			frac23: "⅔",
			frac25: "⅖",
			frac34: "¾",
			frac35: "⅗",
			frac38: "⅜",
			frac45: "⅘",
			frac56: "⅚",
			frac58: "⅝",
			frac78: "⅞",
			frasl: "⁄",
			frown: "⌢",
			Fscr: "ℱ",
			fscr: "𝒻",
			gacute: "ǵ",
			Gamma: "Γ",
			gamma: "γ",
			Gammad: "Ϝ",
			gammad: "ϝ",
			gap: "⪆",
			Gbreve: "Ğ",
			gbreve: "ğ",
			Gcedil: "Ģ",
			Gcirc: "Ĝ",
			gcirc: "ĝ",
			Gcy: "Г",
			gcy: "г",
			Gdot: "Ġ",
			gdot: "ġ",
			gE: "≧",
			ge: "≥",
			gEl: "⪌",
			gel: "⋛",
			geq: "≥",
			geqq: "≧",
			geqslant: "⩾",
			ges: "⩾",
			gescc: "⪩",
			gesdot: "⪀",
			gesdoto: "⪂",
			gesdotol: "⪄",
			gesl: "⋛︀",
			gesles: "⪔",
			Gfr: "𝔊",
			gfr: "𝔤",
			Gg: "⋙",
			gg: "≫",
			ggg: "⋙",
			gimel: "ℷ",
			GJcy: "Ѓ",
			gjcy: "ѓ",
			gl: "≷",
			gla: "⪥",
			glE: "⪒",
			glj: "⪤",
			gnap: "⪊",
			gnapprox: "⪊",
			gnE: "≩",
			gne: "⪈",
			gneq: "⪈",
			gneqq: "≩",
			gnsim: "⋧",
			Gopf: "𝔾",
			gopf: "𝕘",
			grave: "`",
			GreaterEqual: "≥",
			GreaterEqualLess: "⋛",
			GreaterFullEqual: "≧",
			GreaterGreater: "⪢",
			GreaterLess: "≷",
			GreaterSlantEqual: "⩾",
			GreaterTilde: "≳",
			Gscr: "𝒢",
			gscr: "ℊ",
			gsim: "≳",
			gsime: "⪎",
			gsiml: "⪐",
			Gt: "≫",
			GT: ">",
			gt: ">",
			gtcc: "⪧",
			gtcir: "⩺",
			gtdot: "⋗",
			gtlPar: "⦕",
			gtquest: "⩼",
			gtrapprox: "⪆",
			gtrarr: "⥸",
			gtrdot: "⋗",
			gtreqless: "⋛",
			gtreqqless: "⪌",
			gtrless: "≷",
			gtrsim: "≳",
			gvertneqq: "≩︀",
			gvnE: "≩︀",
			Hacek: "ˇ",
			hairsp: " ",
			half: "½",
			hamilt: "ℋ",
			HARDcy: "Ъ",
			hardcy: "ъ",
			hArr: "⇔",
			harr: "↔",
			harrcir: "⥈",
			harrw: "↭",
			Hat: "^",
			hbar: "ℏ",
			Hcirc: "Ĥ",
			hcirc: "ĥ",
			hearts: "♥",
			heartsuit: "♥",
			hellip: "…",
			hercon: "⊹",
			Hfr: "ℌ",
			hfr: "𝔥",
			HilbertSpace: "ℋ",
			hksearow: "⤥",
			hkswarow: "⤦",
			hoarr: "⇿",
			homtht: "∻",
			hookleftarrow: "↩",
			hookrightarrow: "↪",
			Hopf: "ℍ",
			hopf: "𝕙",
			horbar: "―",
			HorizontalLine: "─",
			Hscr: "ℋ",
			hscr: "𝒽",
			hslash: "ℏ",
			Hstrok: "Ħ",
			hstrok: "ħ",
			HumpDownHump: "≎",
			HumpEqual: "≏",
			hybull: "⁃",
			hyphen: "‐",
			Iacute: "Í",
			iacute: "í",
			ic: "⁣",
			Icirc: "Î",
			icirc: "î",
			Icy: "И",
			icy: "и",
			Idot: "İ",
			IEcy: "Е",
			iecy: "е",
			iexcl: "¡",
			iff: "⇔",
			Ifr: "ℑ",
			ifr: "𝔦",
			Igrave: "Ì",
			igrave: "ì",
			ii: "ⅈ",
			iiiint: "⨌",
			iiint: "∭",
			iinfin: "⧜",
			iiota: "℩",
			IJlig: "Ĳ",
			ijlig: "ĳ",
			Im: "ℑ",
			Imacr: "Ī",
			imacr: "ī",
			image: "ℑ",
			ImaginaryI: "ⅈ",
			imagline: "ℐ",
			imagpart: "ℑ",
			imath: "ı",
			imof: "⊷",
			imped: "Ƶ",
			Implies: "⇒",
			in: "∈",
			incare: "℅",
			infin: "∞",
			infintie: "⧝",
			inodot: "ı",
			Int: "∬",
			int: "∫",
			intcal: "⊺",
			integers: "ℤ",
			Integral: "∫",
			intercal: "⊺",
			Intersection: "⋂",
			intlarhk: "⨗",
			intprod: "⨼",
			InvisibleComma: "⁣",
			InvisibleTimes: "⁢",
			IOcy: "Ё",
			iocy: "ё",
			Iogon: "Į",
			iogon: "į",
			Iopf: "𝕀",
			iopf: "𝕚",
			Iota: "Ι",
			iota: "ι",
			iprod: "⨼",
			iquest: "¿",
			Iscr: "ℐ",
			iscr: "𝒾",
			isin: "∈",
			isindot: "⋵",
			isinE: "⋹",
			isins: "⋴",
			isinsv: "⋳",
			isinv: "∈",
			it: "⁢",
			Itilde: "Ĩ",
			itilde: "ĩ",
			Iukcy: "І",
			iukcy: "і",
			Iuml: "Ï",
			iuml: "ï",
			Jcirc: "Ĵ",
			jcirc: "ĵ",
			Jcy: "Й",
			jcy: "й",
			Jfr: "𝔍",
			jfr: "𝔧",
			jmath: "ȷ",
			Jopf: "𝕁",
			jopf: "𝕛",
			Jscr: "𝒥",
			jscr: "𝒿",
			Jsercy: "Ј",
			jsercy: "ј",
			Jukcy: "Є",
			jukcy: "є",
			Kappa: "Κ",
			kappa: "κ",
			kappav: "ϰ",
			Kcedil: "Ķ",
			kcedil: "ķ",
			Kcy: "К",
			kcy: "к",
			Kfr: "𝔎",
			kfr: "𝔨",
			kgreen: "ĸ",
			KHcy: "Х",
			khcy: "х",
			KJcy: "Ќ",
			kjcy: "ќ",
			Kopf: "𝕂",
			kopf: "𝕜",
			Kscr: "𝒦",
			kscr: "𝓀",
			lAarr: "⇚",
			Lacute: "Ĺ",
			lacute: "ĺ",
			laemptyv: "⦴",
			lagran: "ℒ",
			Lambda: "Λ",
			lambda: "λ",
			Lang: "⟪",
			lang: "⟨",
			langd: "⦑",
			langle: "⟨",
			lap: "⪅",
			Laplacetrf: "ℒ",
			laquo: "«",
			Larr: "↞",
			lArr: "⇐",
			larr: "←",
			larrb: "⇤",
			larrbfs: "⤟",
			larrfs: "⤝",
			larrhk: "↩",
			larrlp: "↫",
			larrpl: "⤹",
			larrsim: "⥳",
			larrtl: "↢",
			lat: "⪫",
			lAtail: "⤛",
			latail: "⤙",
			late: "⪭",
			lates: "⪭︀",
			lBarr: "⤎",
			lbarr: "⤌",
			lbbrk: "❲",
			lbrace: "{",
			lbrack: "[",
			lbrke: "⦋",
			lbrksld: "⦏",
			lbrkslu: "⦍",
			Lcaron: "Ľ",
			lcaron: "ľ",
			Lcedil: "Ļ",
			lcedil: "ļ",
			lceil: "⌈",
			lcub: "{",
			Lcy: "Л",
			lcy: "л",
			ldca: "⤶",
			ldquo: "“",
			ldquor: "„",
			ldrdhar: "⥧",
			ldrushar: "⥋",
			ldsh: "↲",
			lE: "≦",
			le: "≤",
			LeftAngleBracket: "⟨",
			LeftArrow: "←",
			Leftarrow: "⇐",
			leftarrow: "←",
			LeftArrowBar: "⇤",
			LeftArrowRightArrow: "⇆",
			leftarrowtail: "↢",
			LeftCeiling: "⌈",
			LeftDoubleBracket: "⟦",
			LeftDownTeeVector: "⥡",
			LeftDownVector: "⇃",
			LeftDownVectorBar: "⥙",
			LeftFloor: "⌊",
			leftharpoondown: "↽",
			leftharpoonup: "↼",
			leftleftarrows: "⇇",
			LeftRightArrow: "↔",
			Leftrightarrow: "⇔",
			leftrightarrow: "↔",
			leftrightarrows: "⇆",
			leftrightharpoons: "⇋",
			leftrightsquigarrow: "↭",
			LeftRightVector: "⥎",
			LeftTee: "⊣",
			LeftTeeArrow: "↤",
			LeftTeeVector: "⥚",
			leftthreetimes: "⋋",
			LeftTriangle: "⊲",
			LeftTriangleBar: "⧏",
			LeftTriangleEqual: "⊴",
			LeftUpDownVector: "⥑",
			LeftUpTeeVector: "⥠",
			LeftUpVector: "↿",
			LeftUpVectorBar: "⥘",
			LeftVector: "↼",
			LeftVectorBar: "⥒",
			lEg: "⪋",
			leg: "⋚",
			leq: "≤",
			leqq: "≦",
			leqslant: "⩽",
			les: "⩽",
			lescc: "⪨",
			lesdot: "⩿",
			lesdoto: "⪁",
			lesdotor: "⪃",
			lesg: "⋚︀",
			lesges: "⪓",
			lessapprox: "⪅",
			lessdot: "⋖",
			lesseqgtr: "⋚",
			lesseqqgtr: "⪋",
			LessEqualGreater: "⋚",
			LessFullEqual: "≦",
			LessGreater: "≶",
			lessgtr: "≶",
			LessLess: "⪡",
			lesssim: "≲",
			LessSlantEqual: "⩽",
			LessTilde: "≲",
			lfisht: "⥼",
			lfloor: "⌊",
			Lfr: "𝔏",
			lfr: "𝔩",
			lg: "≶",
			lgE: "⪑",
			lHar: "⥢",
			lhard: "↽",
			lharu: "↼",
			lharul: "⥪",
			lhblk: "▄",
			LJcy: "Љ",
			ljcy: "љ",
			Ll: "⋘",
			ll: "≪",
			llarr: "⇇",
			llcorner: "⌞",
			Lleftarrow: "⇚",
			llhard: "⥫",
			lltri: "◺",
			Lmidot: "Ŀ",
			lmidot: "ŀ",
			lmoust: "⎰",
			lmoustache: "⎰",
			lnap: "⪉",
			lnapprox: "⪉",
			lnE: "≨",
			lne: "⪇",
			lneq: "⪇",
			lneqq: "≨",
			lnsim: "⋦",
			loang: "⟬",
			loarr: "⇽",
			lobrk: "⟦",
			LongLeftArrow: "⟵",
			Longleftarrow: "⟸",
			longleftarrow: "⟵",
			LongLeftRightArrow: "⟷",
			Longleftrightarrow: "⟺",
			longleftrightarrow: "⟷",
			longmapsto: "⟼",
			LongRightArrow: "⟶",
			Longrightarrow: "⟹",
			longrightarrow: "⟶",
			looparrowleft: "↫",
			looparrowright: "↬",
			lopar: "⦅",
			Lopf: "𝕃",
			lopf: "𝕝",
			loplus: "⨭",
			lotimes: "⨴",
			lowast: "∗",
			lowbar: "_",
			LowerLeftArrow: "↙",
			LowerRightArrow: "↘",
			loz: "◊",
			lozenge: "◊",
			lozf: "⧫",
			lpar: "(",
			lparlt: "⦓",
			lrarr: "⇆",
			lrcorner: "⌟",
			lrhar: "⇋",
			lrhard: "⥭",
			lrm: "‎",
			lrtri: "⊿",
			lsaquo: "‹",
			Lscr: "ℒ",
			lscr: "𝓁",
			Lsh: "↰",
			lsh: "↰",
			lsim: "≲",
			lsime: "⪍",
			lsimg: "⪏",
			lsqb: "[",
			lsquo: "‘",
			lsquor: "‚",
			Lstrok: "Ł",
			lstrok: "ł",
			Lt: "≪",
			LT: "<",
			lt: "<",
			ltcc: "⪦",
			ltcir: "⩹",
			ltdot: "⋖",
			lthree: "⋋",
			ltimes: "⋉",
			ltlarr: "⥶",
			ltquest: "⩻",
			ltri: "◃",
			ltrie: "⊴",
			ltrif: "◂",
			ltrPar: "⦖",
			lurdshar: "⥊",
			luruhar: "⥦",
			lvertneqq: "≨︀",
			lvnE: "≨︀",
			macr: "¯",
			male: "♂",
			malt: "✠",
			maltese: "✠",
			Map: "⤅",
			map: "↦",
			mapsto: "↦",
			mapstodown: "↧",
			mapstoleft: "↤",
			mapstoup: "↥",
			marker: "▮",
			mcomma: "⨩",
			Mcy: "М",
			mcy: "м",
			mdash: "—",
			mDDot: "∺",
			measuredangle: "∡",
			MediumSpace: " ",
			Mellintrf: "ℳ",
			Mfr: "𝔐",
			mfr: "𝔪",
			mho: "℧",
			micro: "µ",
			mid: "∣",
			midast: "*",
			midcir: "⫰",
			middot: "·",
			minus: "−",
			minusb: "⊟",
			minusd: "∸",
			minusdu: "⨪",
			MinusPlus: "∓",
			mlcp: "⫛",
			mldr: "…",
			mnplus: "∓",
			models: "⊧",
			Mopf: "𝕄",
			mopf: "𝕞",
			mp: "∓",
			Mscr: "ℳ",
			mscr: "𝓂",
			mstpos: "∾",
			Mu: "Μ",
			mu: "μ",
			multimap: "⊸",
			mumap: "⊸",
			nabla: "∇",
			Nacute: "Ń",
			nacute: "ń",
			nang: "∠⃒",
			nap: "≉",
			napE: "⩰̸",
			napid: "≋̸",
			napos: "ŉ",
			napprox: "≉",
			natur: "♮",
			natural: "♮",
			naturals: "ℕ",
			nbsp: "\xA0",
			nbump: "≎̸",
			nbumpe: "≏̸",
			ncap: "⩃",
			Ncaron: "Ň",
			ncaron: "ň",
			Ncedil: "Ņ",
			ncedil: "ņ",
			ncong: "≇",
			ncongdot: "⩭̸",
			ncup: "⩂",
			Ncy: "Н",
			ncy: "н",
			ndash: "–",
			ne: "≠",
			nearhk: "⤤",
			neArr: "⇗",
			nearr: "↗",
			nearrow: "↗",
			nedot: "≐̸",
			NegativeMediumSpace: "​",
			NegativeThickSpace: "​",
			NegativeThinSpace: "​",
			NegativeVeryThinSpace: "​",
			nequiv: "≢",
			nesear: "⤨",
			nesim: "≂̸",
			NestedGreaterGreater: "≫",
			NestedLessLess: "≪",
			NewLine: `
`,
			nexist: "∄",
			nexists: "∄",
			Nfr: "𝔑",
			nfr: "𝔫",
			ngE: "≧̸",
			nge: "≱",
			ngeq: "≱",
			ngeqq: "≧̸",
			ngeqslant: "⩾̸",
			nges: "⩾̸",
			nGg: "⋙̸",
			ngsim: "≵",
			nGt: "≫⃒",
			ngt: "≯",
			ngtr: "≯",
			nGtv: "≫̸",
			nhArr: "⇎",
			nharr: "↮",
			nhpar: "⫲",
			ni: "∋",
			nis: "⋼",
			nisd: "⋺",
			niv: "∋",
			NJcy: "Њ",
			njcy: "њ",
			nlArr: "⇍",
			nlarr: "↚",
			nldr: "‥",
			nlE: "≦̸",
			nle: "≰",
			nLeftarrow: "⇍",
			nleftarrow: "↚",
			nLeftrightarrow: "⇎",
			nleftrightarrow: "↮",
			nleq: "≰",
			nleqq: "≦̸",
			nleqslant: "⩽̸",
			nles: "⩽̸",
			nless: "≮",
			nLl: "⋘̸",
			nlsim: "≴",
			nLt: "≪⃒",
			nlt: "≮",
			nltri: "⋪",
			nltrie: "⋬",
			nLtv: "≪̸",
			nmid: "∤",
			NoBreak: "⁠",
			NonBreakingSpace: "\xA0",
			Nopf: "ℕ",
			nopf: "𝕟",
			Not: "⫬",
			not: "¬",
			NotCongruent: "≢",
			NotCupCap: "≭",
			NotDoubleVerticalBar: "∦",
			NotElement: "∉",
			NotEqual: "≠",
			NotEqualTilde: "≂̸",
			NotExists: "∄",
			NotGreater: "≯",
			NotGreaterEqual: "≱",
			NotGreaterFullEqual: "≧̸",
			NotGreaterGreater: "≫̸",
			NotGreaterLess: "≹",
			NotGreaterSlantEqual: "⩾̸",
			NotGreaterTilde: "≵",
			NotHumpDownHump: "≎̸",
			NotHumpEqual: "≏̸",
			notin: "∉",
			notindot: "⋵̸",
			notinE: "⋹̸",
			notinva: "∉",
			notinvb: "⋷",
			notinvc: "⋶",
			NotLeftTriangle: "⋪",
			NotLeftTriangleBar: "⧏̸",
			NotLeftTriangleEqual: "⋬",
			NotLess: "≮",
			NotLessEqual: "≰",
			NotLessGreater: "≸",
			NotLessLess: "≪̸",
			NotLessSlantEqual: "⩽̸",
			NotLessTilde: "≴",
			NotNestedGreaterGreater: "⪢̸",
			NotNestedLessLess: "⪡̸",
			notni: "∌",
			notniva: "∌",
			notnivb: "⋾",
			notnivc: "⋽",
			NotPrecedes: "⊀",
			NotPrecedesEqual: "⪯̸",
			NotPrecedesSlantEqual: "⋠",
			NotReverseElement: "∌",
			NotRightTriangle: "⋫",
			NotRightTriangleBar: "⧐̸",
			NotRightTriangleEqual: "⋭",
			NotSquareSubset: "⊏̸",
			NotSquareSubsetEqual: "⋢",
			NotSquareSuperset: "⊐̸",
			NotSquareSupersetEqual: "⋣",
			NotSubset: "⊂⃒",
			NotSubsetEqual: "⊈",
			NotSucceeds: "⊁",
			NotSucceedsEqual: "⪰̸",
			NotSucceedsSlantEqual: "⋡",
			NotSucceedsTilde: "≿̸",
			NotSuperset: "⊃⃒",
			NotSupersetEqual: "⊉",
			NotTilde: "≁",
			NotTildeEqual: "≄",
			NotTildeFullEqual: "≇",
			NotTildeTilde: "≉",
			NotVerticalBar: "∤",
			npar: "∦",
			nparallel: "∦",
			nparsl: "⫽⃥",
			npart: "∂̸",
			npolint: "⨔",
			npr: "⊀",
			nprcue: "⋠",
			npre: "⪯̸",
			nprec: "⊀",
			npreceq: "⪯̸",
			nrArr: "⇏",
			nrarr: "↛",
			nrarrc: "⤳̸",
			nrarrw: "↝̸",
			nRightarrow: "⇏",
			nrightarrow: "↛",
			nrtri: "⋫",
			nrtrie: "⋭",
			nsc: "⊁",
			nsccue: "⋡",
			nsce: "⪰̸",
			Nscr: "𝒩",
			nscr: "𝓃",
			nshortmid: "∤",
			nshortparallel: "∦",
			nsim: "≁",
			nsime: "≄",
			nsimeq: "≄",
			nsmid: "∤",
			nspar: "∦",
			nsqsube: "⋢",
			nsqsupe: "⋣",
			nsub: "⊄",
			nsubE: "⫅̸",
			nsube: "⊈",
			nsubset: "⊂⃒",
			nsubseteq: "⊈",
			nsubseteqq: "⫅̸",
			nsucc: "⊁",
			nsucceq: "⪰̸",
			nsup: "⊅",
			nsupE: "⫆̸",
			nsupe: "⊉",
			nsupset: "⊃⃒",
			nsupseteq: "⊉",
			nsupseteqq: "⫆̸",
			ntgl: "≹",
			Ntilde: "Ñ",
			ntilde: "ñ",
			ntlg: "≸",
			ntriangleleft: "⋪",
			ntrianglelefteq: "⋬",
			ntriangleright: "⋫",
			ntrianglerighteq: "⋭",
			Nu: "Ν",
			nu: "ν",
			num: "#",
			numero: "№",
			numsp: " ",
			nvap: "≍⃒",
			nVDash: "⊯",
			nVdash: "⊮",
			nvDash: "⊭",
			nvdash: "⊬",
			nvge: "≥⃒",
			nvgt: ">⃒",
			nvHarr: "⤄",
			nvinfin: "⧞",
			nvlArr: "⤂",
			nvle: "≤⃒",
			nvlt: "<⃒",
			nvltrie: "⊴⃒",
			nvrArr: "⤃",
			nvrtrie: "⊵⃒",
			nvsim: "∼⃒",
			nwarhk: "⤣",
			nwArr: "⇖",
			nwarr: "↖",
			nwarrow: "↖",
			nwnear: "⤧",
			Oacute: "Ó",
			oacute: "ó",
			oast: "⊛",
			ocir: "⊚",
			Ocirc: "Ô",
			ocirc: "ô",
			Ocy: "О",
			ocy: "о",
			odash: "⊝",
			Odblac: "Ő",
			odblac: "ő",
			odiv: "⨸",
			odot: "⊙",
			odsold: "⦼",
			OElig: "Œ",
			oelig: "œ",
			ofcir: "⦿",
			Ofr: "𝔒",
			ofr: "𝔬",
			ogon: "˛",
			Ograve: "Ò",
			ograve: "ò",
			ogt: "⧁",
			ohbar: "⦵",
			ohm: "Ω",
			oint: "∮",
			olarr: "↺",
			olcir: "⦾",
			olcross: "⦻",
			oline: "‾",
			olt: "⧀",
			Omacr: "Ō",
			omacr: "ō",
			Omega: "Ω",
			omega: "ω",
			Omicron: "Ο",
			omicron: "ο",
			omid: "⦶",
			ominus: "⊖",
			Oopf: "𝕆",
			oopf: "𝕠",
			opar: "⦷",
			OpenCurlyDoubleQuote: "“",
			OpenCurlyQuote: "‘",
			operp: "⦹",
			oplus: "⊕",
			Or: "⩔",
			or: "∨",
			orarr: "↻",
			ord: "⩝",
			order: "ℴ",
			orderof: "ℴ",
			ordf: "ª",
			ordm: "º",
			origof: "⊶",
			oror: "⩖",
			orslope: "⩗",
			orv: "⩛",
			oS: "Ⓢ",
			Oscr: "𝒪",
			oscr: "ℴ",
			Oslash: "Ø",
			oslash: "ø",
			osol: "⊘",
			Otilde: "Õ",
			otilde: "õ",
			Otimes: "⨷",
			otimes: "⊗",
			otimesas: "⨶",
			Ouml: "Ö",
			ouml: "ö",
			ovbar: "⌽",
			OverBar: "‾",
			OverBrace: "⏞",
			OverBracket: "⎴",
			OverParenthesis: "⏜",
			par: "∥",
			para: "¶",
			parallel: "∥",
			parsim: "⫳",
			parsl: "⫽",
			part: "∂",
			PartialD: "∂",
			Pcy: "П",
			pcy: "п",
			percnt: "%",
			period: ".",
			permil: "‰",
			perp: "⊥",
			pertenk: "‱",
			Pfr: "𝔓",
			pfr: "𝔭",
			Phi: "Φ",
			phi: "φ",
			phiv: "ϕ",
			phmmat: "ℳ",
			phone: "☎",
			Pi: "Π",
			pi: "π",
			pitchfork: "⋔",
			piv: "ϖ",
			planck: "ℏ",
			planckh: "ℎ",
			plankv: "ℏ",
			plus: "+",
			plusacir: "⨣",
			plusb: "⊞",
			pluscir: "⨢",
			plusdo: "∔",
			plusdu: "⨥",
			pluse: "⩲",
			PlusMinus: "±",
			plusmn: "±",
			plussim: "⨦",
			plustwo: "⨧",
			pm: "±",
			Poincareplane: "ℌ",
			pointint: "⨕",
			Popf: "ℙ",
			popf: "𝕡",
			pound: "£",
			Pr: "⪻",
			pr: "≺",
			prap: "⪷",
			prcue: "≼",
			prE: "⪳",
			pre: "⪯",
			prec: "≺",
			precapprox: "⪷",
			preccurlyeq: "≼",
			Precedes: "≺",
			PrecedesEqual: "⪯",
			PrecedesSlantEqual: "≼",
			PrecedesTilde: "≾",
			preceq: "⪯",
			precnapprox: "⪹",
			precneqq: "⪵",
			precnsim: "⋨",
			precsim: "≾",
			Prime: "″",
			prime: "′",
			primes: "ℙ",
			prnap: "⪹",
			prnE: "⪵",
			prnsim: "⋨",
			prod: "∏",
			Product: "∏",
			profalar: "⌮",
			profline: "⌒",
			profsurf: "⌓",
			prop: "∝",
			Proportion: "∷",
			Proportional: "∝",
			propto: "∝",
			prsim: "≾",
			prurel: "⊰",
			Pscr: "𝒫",
			pscr: "𝓅",
			Psi: "Ψ",
			psi: "ψ",
			puncsp: " ",
			Qfr: "𝔔",
			qfr: "𝔮",
			qint: "⨌",
			Qopf: "ℚ",
			qopf: "𝕢",
			qprime: "⁗",
			Qscr: "𝒬",
			qscr: "𝓆",
			quaternions: "ℍ",
			quatint: "⨖",
			quest: "?",
			questeq: "≟",
			QUOT: "\"",
			quot: "\"",
			rAarr: "⇛",
			race: "∽̱",
			Racute: "Ŕ",
			racute: "ŕ",
			radic: "√",
			raemptyv: "⦳",
			Rang: "⟫",
			rang: "⟩",
			rangd: "⦒",
			range: "⦥",
			rangle: "⟩",
			raquo: "»",
			Rarr: "↠",
			rArr: "⇒",
			rarr: "→",
			rarrap: "⥵",
			rarrb: "⇥",
			rarrbfs: "⤠",
			rarrc: "⤳",
			rarrfs: "⤞",
			rarrhk: "↪",
			rarrlp: "↬",
			rarrpl: "⥅",
			rarrsim: "⥴",
			Rarrtl: "⤖",
			rarrtl: "↣",
			rarrw: "↝",
			rAtail: "⤜",
			ratail: "⤚",
			ratio: "∶",
			rationals: "ℚ",
			RBarr: "⤐",
			rBarr: "⤏",
			rbarr: "⤍",
			rbbrk: "❳",
			rbrace: "}",
			rbrack: "]",
			rbrke: "⦌",
			rbrksld: "⦎",
			rbrkslu: "⦐",
			Rcaron: "Ř",
			rcaron: "ř",
			Rcedil: "Ŗ",
			rcedil: "ŗ",
			rceil: "⌉",
			rcub: "}",
			Rcy: "Р",
			rcy: "р",
			rdca: "⤷",
			rdldhar: "⥩",
			rdquo: "”",
			rdquor: "”",
			rdsh: "↳",
			Re: "ℜ",
			real: "ℜ",
			realine: "ℛ",
			realpart: "ℜ",
			reals: "ℝ",
			rect: "▭",
			REG: "®",
			reg: "®",
			ReverseElement: "∋",
			ReverseEquilibrium: "⇋",
			ReverseUpEquilibrium: "⥯",
			rfisht: "⥽",
			rfloor: "⌋",
			Rfr: "ℜ",
			rfr: "𝔯",
			rHar: "⥤",
			rhard: "⇁",
			rharu: "⇀",
			rharul: "⥬",
			Rho: "Ρ",
			rho: "ρ",
			rhov: "ϱ",
			RightAngleBracket: "⟩",
			RightArrow: "→",
			Rightarrow: "⇒",
			rightarrow: "→",
			RightArrowBar: "⇥",
			RightArrowLeftArrow: "⇄",
			rightarrowtail: "↣",
			RightCeiling: "⌉",
			RightDoubleBracket: "⟧",
			RightDownTeeVector: "⥝",
			RightDownVector: "⇂",
			RightDownVectorBar: "⥕",
			RightFloor: "⌋",
			rightharpoondown: "⇁",
			rightharpoonup: "⇀",
			rightleftarrows: "⇄",
			rightleftharpoons: "⇌",
			rightrightarrows: "⇉",
			rightsquigarrow: "↝",
			RightTee: "⊢",
			RightTeeArrow: "↦",
			RightTeeVector: "⥛",
			rightthreetimes: "⋌",
			RightTriangle: "⊳",
			RightTriangleBar: "⧐",
			RightTriangleEqual: "⊵",
			RightUpDownVector: "⥏",
			RightUpTeeVector: "⥜",
			RightUpVector: "↾",
			RightUpVectorBar: "⥔",
			RightVector: "⇀",
			RightVectorBar: "⥓",
			ring: "˚",
			risingdotseq: "≓",
			rlarr: "⇄",
			rlhar: "⇌",
			rlm: "‏",
			rmoust: "⎱",
			rmoustache: "⎱",
			rnmid: "⫮",
			roang: "⟭",
			roarr: "⇾",
			robrk: "⟧",
			ropar: "⦆",
			Ropf: "ℝ",
			ropf: "𝕣",
			roplus: "⨮",
			rotimes: "⨵",
			RoundImplies: "⥰",
			rpar: ")",
			rpargt: "⦔",
			rppolint: "⨒",
			rrarr: "⇉",
			Rrightarrow: "⇛",
			rsaquo: "›",
			Rscr: "ℛ",
			rscr: "𝓇",
			Rsh: "↱",
			rsh: "↱",
			rsqb: "]",
			rsquo: "’",
			rsquor: "’",
			rthree: "⋌",
			rtimes: "⋊",
			rtri: "▹",
			rtrie: "⊵",
			rtrif: "▸",
			rtriltri: "⧎",
			RuleDelayed: "⧴",
			ruluhar: "⥨",
			rx: "℞",
			Sacute: "Ś",
			sacute: "ś",
			sbquo: "‚",
			Sc: "⪼",
			sc: "≻",
			scap: "⪸",
			Scaron: "Š",
			scaron: "š",
			sccue: "≽",
			scE: "⪴",
			sce: "⪰",
			Scedil: "Ş",
			scedil: "ş",
			Scirc: "Ŝ",
			scirc: "ŝ",
			scnap: "⪺",
			scnE: "⪶",
			scnsim: "⋩",
			scpolint: "⨓",
			scsim: "≿",
			Scy: "С",
			scy: "с",
			sdot: "⋅",
			sdotb: "⊡",
			sdote: "⩦",
			searhk: "⤥",
			seArr: "⇘",
			searr: "↘",
			searrow: "↘",
			sect: "§",
			semi: ";",
			seswar: "⤩",
			setminus: "∖",
			setmn: "∖",
			sext: "✶",
			Sfr: "𝔖",
			sfr: "𝔰",
			sfrown: "⌢",
			sharp: "♯",
			SHCHcy: "Щ",
			shchcy: "щ",
			SHcy: "Ш",
			shcy: "ш",
			ShortDownArrow: "↓",
			ShortLeftArrow: "←",
			shortmid: "∣",
			shortparallel: "∥",
			ShortRightArrow: "→",
			ShortUpArrow: "↑",
			shy: "­",
			Sigma: "Σ",
			sigma: "σ",
			sigmaf: "ς",
			sigmav: "ς",
			sim: "∼",
			simdot: "⩪",
			sime: "≃",
			simeq: "≃",
			simg: "⪞",
			simgE: "⪠",
			siml: "⪝",
			simlE: "⪟",
			simne: "≆",
			simplus: "⨤",
			simrarr: "⥲",
			slarr: "←",
			SmallCircle: "∘",
			smallsetminus: "∖",
			smashp: "⨳",
			smeparsl: "⧤",
			smid: "∣",
			smile: "⌣",
			smt: "⪪",
			smte: "⪬",
			smtes: "⪬︀",
			SOFTcy: "Ь",
			softcy: "ь",
			sol: "/",
			solb: "⧄",
			solbar: "⌿",
			Sopf: "𝕊",
			sopf: "𝕤",
			spades: "♠",
			spadesuit: "♠",
			spar: "∥",
			sqcap: "⊓",
			sqcaps: "⊓︀",
			sqcup: "⊔",
			sqcups: "⊔︀",
			Sqrt: "√",
			sqsub: "⊏",
			sqsube: "⊑",
			sqsubset: "⊏",
			sqsubseteq: "⊑",
			sqsup: "⊐",
			sqsupe: "⊒",
			sqsupset: "⊐",
			sqsupseteq: "⊒",
			squ: "□",
			Square: "□",
			square: "□",
			SquareIntersection: "⊓",
			SquareSubset: "⊏",
			SquareSubsetEqual: "⊑",
			SquareSuperset: "⊐",
			SquareSupersetEqual: "⊒",
			SquareUnion: "⊔",
			squarf: "▪",
			squf: "▪",
			srarr: "→",
			Sscr: "𝒮",
			sscr: "𝓈",
			ssetmn: "∖",
			ssmile: "⌣",
			sstarf: "⋆",
			Star: "⋆",
			star: "☆",
			starf: "★",
			straightepsilon: "ϵ",
			straightphi: "ϕ",
			strns: "¯",
			Sub: "⋐",
			sub: "⊂",
			subdot: "⪽",
			subE: "⫅",
			sube: "⊆",
			subedot: "⫃",
			submult: "⫁",
			subnE: "⫋",
			subne: "⊊",
			subplus: "⪿",
			subrarr: "⥹",
			Subset: "⋐",
			subset: "⊂",
			subseteq: "⊆",
			subseteqq: "⫅",
			SubsetEqual: "⊆",
			subsetneq: "⊊",
			subsetneqq: "⫋",
			subsim: "⫇",
			subsub: "⫕",
			subsup: "⫓",
			succ: "≻",
			succapprox: "⪸",
			succcurlyeq: "≽",
			Succeeds: "≻",
			SucceedsEqual: "⪰",
			SucceedsSlantEqual: "≽",
			SucceedsTilde: "≿",
			succeq: "⪰",
			succnapprox: "⪺",
			succneqq: "⪶",
			succnsim: "⋩",
			succsim: "≿",
			SuchThat: "∋",
			Sum: "∑",
			sum: "∑",
			sung: "♪",
			Sup: "⋑",
			sup: "⊃",
			sup1: "¹",
			sup2: "²",
			sup3: "³",
			supdot: "⪾",
			supdsub: "⫘",
			supE: "⫆",
			supe: "⊇",
			supedot: "⫄",
			Superset: "⊃",
			SupersetEqual: "⊇",
			suphsol: "⟉",
			suphsub: "⫗",
			suplarr: "⥻",
			supmult: "⫂",
			supnE: "⫌",
			supne: "⊋",
			supplus: "⫀",
			Supset: "⋑",
			supset: "⊃",
			supseteq: "⊇",
			supseteqq: "⫆",
			supsetneq: "⊋",
			supsetneqq: "⫌",
			supsim: "⫈",
			supsub: "⫔",
			supsup: "⫖",
			swarhk: "⤦",
			swArr: "⇙",
			swarr: "↙",
			swarrow: "↙",
			swnwar: "⤪",
			szlig: "ß",
			Tab: "	",
			target: "⌖",
			Tau: "Τ",
			tau: "τ",
			tbrk: "⎴",
			Tcaron: "Ť",
			tcaron: "ť",
			Tcedil: "Ţ",
			tcedil: "ţ",
			Tcy: "Т",
			tcy: "т",
			tdot: "⃛",
			telrec: "⌕",
			Tfr: "𝔗",
			tfr: "𝔱",
			there4: "∴",
			Therefore: "∴",
			therefore: "∴",
			Theta: "Θ",
			theta: "θ",
			thetasym: "ϑ",
			thetav: "ϑ",
			thickapprox: "≈",
			thicksim: "∼",
			ThickSpace: "  ",
			thinsp: " ",
			ThinSpace: " ",
			thkap: "≈",
			thksim: "∼",
			THORN: "Þ",
			thorn: "þ",
			Tilde: "∼",
			tilde: "˜",
			TildeEqual: "≃",
			TildeFullEqual: "≅",
			TildeTilde: "≈",
			times: "×",
			timesb: "⊠",
			timesbar: "⨱",
			timesd: "⨰",
			tint: "∭",
			toea: "⤨",
			top: "⊤",
			topbot: "⌶",
			topcir: "⫱",
			Topf: "𝕋",
			topf: "𝕥",
			topfork: "⫚",
			tosa: "⤩",
			tprime: "‴",
			TRADE: "™",
			trade: "™",
			triangle: "▵",
			triangledown: "▿",
			triangleleft: "◃",
			trianglelefteq: "⊴",
			triangleq: "≜",
			triangleright: "▹",
			trianglerighteq: "⊵",
			tridot: "◬",
			trie: "≜",
			triminus: "⨺",
			TripleDot: "⃛",
			triplus: "⨹",
			trisb: "⧍",
			tritime: "⨻",
			trpezium: "⏢",
			Tscr: "𝒯",
			tscr: "𝓉",
			TScy: "Ц",
			tscy: "ц",
			TSHcy: "Ћ",
			tshcy: "ћ",
			Tstrok: "Ŧ",
			tstrok: "ŧ",
			twixt: "≬",
			twoheadleftarrow: "↞",
			twoheadrightarrow: "↠",
			Uacute: "Ú",
			uacute: "ú",
			Uarr: "↟",
			uArr: "⇑",
			uarr: "↑",
			Uarrocir: "⥉",
			Ubrcy: "Ў",
			ubrcy: "ў",
			Ubreve: "Ŭ",
			ubreve: "ŭ",
			Ucirc: "Û",
			ucirc: "û",
			Ucy: "У",
			ucy: "у",
			udarr: "⇅",
			Udblac: "Ű",
			udblac: "ű",
			udhar: "⥮",
			ufisht: "⥾",
			Ufr: "𝔘",
			ufr: "𝔲",
			Ugrave: "Ù",
			ugrave: "ù",
			uHar: "⥣",
			uharl: "↿",
			uharr: "↾",
			uhblk: "▀",
			ulcorn: "⌜",
			ulcorner: "⌜",
			ulcrop: "⌏",
			ultri: "◸",
			Umacr: "Ū",
			umacr: "ū",
			uml: "¨",
			UnderBar: "_",
			UnderBrace: "⏟",
			UnderBracket: "⎵",
			UnderParenthesis: "⏝",
			Union: "⋃",
			UnionPlus: "⊎",
			Uogon: "Ų",
			uogon: "ų",
			Uopf: "𝕌",
			uopf: "𝕦",
			UpArrow: "↑",
			Uparrow: "⇑",
			uparrow: "↑",
			UpArrowBar: "⤒",
			UpArrowDownArrow: "⇅",
			UpDownArrow: "↕",
			Updownarrow: "⇕",
			updownarrow: "↕",
			UpEquilibrium: "⥮",
			upharpoonleft: "↿",
			upharpoonright: "↾",
			uplus: "⊎",
			UpperLeftArrow: "↖",
			UpperRightArrow: "↗",
			Upsi: "ϒ",
			upsi: "υ",
			upsih: "ϒ",
			Upsilon: "Υ",
			upsilon: "υ",
			UpTee: "⊥",
			UpTeeArrow: "↥",
			upuparrows: "⇈",
			urcorn: "⌝",
			urcorner: "⌝",
			urcrop: "⌎",
			Uring: "Ů",
			uring: "ů",
			urtri: "◹",
			Uscr: "𝒰",
			uscr: "𝓊",
			utdot: "⋰",
			Utilde: "Ũ",
			utilde: "ũ",
			utri: "▵",
			utrif: "▴",
			uuarr: "⇈",
			Uuml: "Ü",
			uuml: "ü",
			uwangle: "⦧",
			vangrt: "⦜",
			varepsilon: "ϵ",
			varkappa: "ϰ",
			varnothing: "∅",
			varphi: "ϕ",
			varpi: "ϖ",
			varpropto: "∝",
			vArr: "⇕",
			varr: "↕",
			varrho: "ϱ",
			varsigma: "ς",
			varsubsetneq: "⊊︀",
			varsubsetneqq: "⫋︀",
			varsupsetneq: "⊋︀",
			varsupsetneqq: "⫌︀",
			vartheta: "ϑ",
			vartriangleleft: "⊲",
			vartriangleright: "⊳",
			Vbar: "⫫",
			vBar: "⫨",
			vBarv: "⫩",
			Vcy: "В",
			vcy: "в",
			VDash: "⊫",
			Vdash: "⊩",
			vDash: "⊨",
			vdash: "⊢",
			Vdashl: "⫦",
			Vee: "⋁",
			vee: "∨",
			veebar: "⊻",
			veeeq: "≚",
			vellip: "⋮",
			Verbar: "‖",
			verbar: "|",
			Vert: "‖",
			vert: "|",
			VerticalBar: "∣",
			VerticalLine: "|",
			VerticalSeparator: "❘",
			VerticalTilde: "≀",
			VeryThinSpace: " ",
			Vfr: "𝔙",
			vfr: "𝔳",
			vltri: "⊲",
			vnsub: "⊂⃒",
			vnsup: "⊃⃒",
			Vopf: "𝕍",
			vopf: "𝕧",
			vprop: "∝",
			vrtri: "⊳",
			Vscr: "𝒱",
			vscr: "𝓋",
			vsubnE: "⫋︀",
			vsubne: "⊊︀",
			vsupnE: "⫌︀",
			vsupne: "⊋︀",
			Vvdash: "⊪",
			vzigzag: "⦚",
			Wcirc: "Ŵ",
			wcirc: "ŵ",
			wedbar: "⩟",
			Wedge: "⋀",
			wedge: "∧",
			wedgeq: "≙",
			weierp: "℘",
			Wfr: "𝔚",
			wfr: "𝔴",
			Wopf: "𝕎",
			wopf: "𝕨",
			wp: "℘",
			wr: "≀",
			wreath: "≀",
			Wscr: "𝒲",
			wscr: "𝓌",
			xcap: "⋂",
			xcirc: "◯",
			xcup: "⋃",
			xdtri: "▽",
			Xfr: "𝔛",
			xfr: "𝔵",
			xhArr: "⟺",
			xharr: "⟷",
			Xi: "Ξ",
			xi: "ξ",
			xlArr: "⟸",
			xlarr: "⟵",
			xmap: "⟼",
			xnis: "⋻",
			xodot: "⨀",
			Xopf: "𝕏",
			xopf: "𝕩",
			xoplus: "⨁",
			xotime: "⨂",
			xrArr: "⟹",
			xrarr: "⟶",
			Xscr: "𝒳",
			xscr: "𝓍",
			xsqcup: "⨆",
			xuplus: "⨄",
			xutri: "△",
			xvee: "⋁",
			xwedge: "⋀",
			Yacute: "Ý",
			yacute: "ý",
			YAcy: "Я",
			yacy: "я",
			Ycirc: "Ŷ",
			ycirc: "ŷ",
			Ycy: "Ы",
			ycy: "ы",
			yen: "¥",
			Yfr: "𝔜",
			yfr: "𝔶",
			YIcy: "Ї",
			yicy: "ї",
			Yopf: "𝕐",
			yopf: "𝕪",
			Yscr: "𝒴",
			yscr: "𝓎",
			YUcy: "Ю",
			yucy: "ю",
			Yuml: "Ÿ",
			yuml: "ÿ",
			Zacute: "Ź",
			zacute: "ź",
			Zcaron: "Ž",
			zcaron: "ž",
			Zcy: "З",
			zcy: "з",
			Zdot: "Ż",
			zdot: "ż",
			zeetrf: "ℨ",
			ZeroWidthSpace: "​",
			Zeta: "Ζ",
			zeta: "ζ",
			Zfr: "ℨ",
			zfr: "𝔷",
			ZHcy: "Ж",
			zhcy: "ж",
			zigrarr: "⇝",
			Zopf: "ℤ",
			zopf: "𝕫",
			Zscr: "𝒵",
			zscr: "𝓏",
			zwj: "‍",
			zwnj: "‌"
		}), e.entityMap = e.HTML_ENTITIES;
	})), Xt = Le(((e) => {
		var r = Me().NAMESPACE, t = Me().tagNamePattern, n = 0, a = 1, l = 2, s = 3, p = 4, v = 5, b = 6, T = 7;
		function h(f, m) {
			this.message = f, this.locator = m, Error.captureStackTrace && Error.captureStackTrace(this, h);
		}
		h.prototype = /* @__PURE__ */ new Error(), h.prototype.name = h.name;
		function N() {}
		N.prototype = { parse: function(f, m, w) {
			var S = this.domBuilder;
			S.startDocument(), _(m, m = {}), L(f, m, w, S, this.errorHandler), S.endDocument();
		} };
		function L(f, m, w, S, A) {
			function I(B) {
				if (B > 65535) {
					B -= 65536;
					var te = 55296 + (B >> 10), ur = 56320 + (B & 1023);
					return String.fromCharCode(te, ur);
				} else return String.fromCharCode(B);
			}
			function q(B) {
				var te = B.slice(1, -1);
				return Object.hasOwnProperty.call(w, te) ? w[te] : te.charAt(0) === "#" ? I(parseInt(te.substr(1).replace("x", "0x"))) : (A.error("entity not found:" + B), B);
			}
			function k(B) {
				if (B > Z) {
					var te = f.substring(Z, B).replace(/&#?\w+;/g, q);
					z && E(Z), S.characters(te, 0, B - Z), Z = B;
				}
			}
			function E(B, te) {
				for (; B >= x && (te = F.exec(f));) D = te.index, x = D + te[0].length, z.lineNumber++;
				z.columnNumber = B - D + 1;
			}
			for (var D = 0, x = 0, F = /.*(?:\r\n?|\n)|.*$/g, z = S.locator, re = [{ currentNSMap: m }], ye = {}, Z = 0;;) {
				try {
					var Y = f.indexOf("<", Z);
					if (Y < 0) {
						if (!f.substr(Z).match(/^\s*$/)) {
							var fe = S.doc, be = fe.createTextNode(f.substr(Z));
							fe.appendChild(be), S.currentElement = be;
						}
						return;
					}
					switch (Y > Z && k(Y), f.charAt(Y + 1)) {
						case "/":
							var K = f.indexOf(">", Y + 3), R = f.substring(Y + 2, K).replace(/^([\s\S]*?[^ \t\n\r])?[ \t\n\r]*$/, "$1"), oe = re.pop();
							K < 0 ? (R = f.substring(Y + 2).replace(/[\s<].*/, ""), A.error("end tag name: " + R + " is not complete:" + oe.tagName), K = Y + 1 + R.length) : R.match(/\s</) ? (R = R.replace(/[\s<].*/, ""), A.error("end tag name: " + R + " maybe not complete"), K = Y + 1 + R.length) : /[ \t\n\r]/.test(R) && t.test(R.split(/[ \t\n\r]/)[0]) && A.error("end tag name is followed by whitespace and trailing content: \"" + R + "\"");
							var pe = oe.localNSMap, G = oe.tagName == R;
							if (G || oe.tagName && oe.tagName.toLowerCase() == R.toLowerCase()) {
								if (S.endElement(oe.uri, oe.localName, R), pe) for (var me in pe) Object.prototype.hasOwnProperty.call(pe, me) && S.endPrefixMapping(me);
								G || A.fatalError("end tag name: " + R + " is not match the current start tagName:" + oe.tagName);
							} else re.push(oe);
							K++;
							break;
						case "?":
							z && E(Y), K = V(f, Y, S);
							break;
						case "!":
							z && E(Y), K = P(f, Y, S, A);
							break;
						default:
							z && E(Y);
							var Q = new U(), we = re[re.length - 1].currentNSMap, K = H(f, Y, Q, we, q, A), Ge = Q.length;
							if (!Q.closed && C(f, K, Q.tagName, ye) && (Q.closed = !0, w.nbsp || A.warning("unclosed xml attribute")), z && Ge) {
								for (var xr = j(z, {}), Ze = 0; Ze < Ge; Ze++) {
									var ce = Q[Ze];
									E(ce.offset), ce.locator = j(z, {});
								}
								S.locator = xr, M(Q, S, we) && re.push(Q), S.locator = z;
							} else M(Q, S, we) && re.push(Q);
							r.isHTML(Q.uri) && !Q.closed ? K = g(f, K, Q.tagName, q, S) : K++;
					}
				} catch (B) {
					if (B instanceof h) throw B;
					A.error("element parse error: " + B), K = -1;
				}
				K > Z ? Z = K : k(Math.max(Y, Z) + 1);
			}
		}
		function j(f, m) {
			return m.lineNumber = f.lineNumber, m.columnNumber = f.columnNumber, m;
		}
		function H(f, m, w, S, A, I) {
			function q(z, re, ye) {
				w.attributeNames.hasOwnProperty(z) && I.fatalError("Attribute " + z + " redefined"), w.addValue(z, re.replace(/[\t\n\r]/g, " ").replace(/&#?\w+;/g, A), ye);
			}
			for (var k, E, D = ++m, x = n;;) {
				var F = f.charAt(D);
				if (x === n && F === "<") throw new Error("unexpected < in tag name: " + f.slice(m, D));
				switch (F) {
					case "=":
						if (x === a) k = f.slice(m, D), x = s;
						else if (x === l) x = s;
						else throw new Error("attribute equal must after attrName");
						break;
					case "'":
					case "\"":
						if (x === s || x === a) if (x === a && (I.warning("attribute value must after \"=\""), k = f.slice(m, D)), m = D + 1, D = f.indexOf(F, m), D > 0) E = f.slice(m, D), q(k, E, m - 1), x = v;
						else throw new Error("attribute value no end '" + F + "' match");
						else if (x == p) E = f.slice(m, D), q(k, E, m), I.warning("attribute \"" + k + "\" missed start quot(" + F + ")!!"), m = D + 1, x = v;
						else throw new Error("attribute value must after \"=\"");
						break;
					case "/":
						switch (x) {
							case n: w.setTagName(f.slice(m, D));
							case v:
							case b:
							case T: x = T, w.closed = !0;
							case p:
							case a: break;
							case l:
								w.closed = !0;
								break;
							default: throw new Error("attribute invalid close char('/')");
						}
						break;
					case "": return I.error("unexpected end of input"), x == n && w.setTagName(f.slice(m, D)), D;
					case ">":
						switch (x) {
							case n: w.setTagName(f.slice(m, D));
							case v:
							case b:
							case T: break;
							case p:
							case a: E = f.slice(m, D), E.slice(-1) === "/" && (w.closed = !0, E = E.slice(0, -1));
							case l:
								x === l && (E = k), x == p ? (I.warning("attribute \"" + E + "\" missed quot(\")!"), q(k, E, m)) : ((!r.isHTML(S[""]) || !E.match(/^(?:disabled|checked|selected)$/i)) && I.warning("attribute \"" + E + "\" missed value!! \"" + E + "\" instead!!"), q(E, E, m));
								break;
							case s: throw new Error("attribute value missed!!");
						}
						return D;
					case "": F = " ";
					default: if (F <= " ") switch (x) {
						case n:
							w.setTagName(f.slice(m, D)), x = b;
							break;
						case a:
							k = f.slice(m, D), x = l;
							break;
						case p:
							var E = f.slice(m, D);
							I.warning("attribute \"" + E + "\" missed quot(\")!!"), q(k, E, m);
						case v: x = b;
					}
					else switch (x) {
						case l:
							w.tagName, (!r.isHTML(S[""]) || !k.match(/^(?:disabled|checked|selected)$/i)) && I.warning("attribute \"" + k + "\" missed value!! \"" + k + "\" instead2!!"), q(k, k, m), m = D, x = a;
							break;
						case v: I.warning("attribute space is required\"" + k + "\"!!");
						case b:
							x = a, m = D;
							break;
						case s:
							x = p, m = D;
							break;
						case T: throw new Error("elements closed character '/' and '>' must be connected to");
					}
				}
				D++;
			}
		}
		function M(f, m, w) {
			for (var S = f.tagName, A = null, F = f.length; F--;) {
				var I = f[F], q = I.qName, k = I.value, z = q.indexOf(":");
				if (z > 0) var E = I.prefix = q.slice(0, z), D = q.slice(z + 1), x = E === "xmlns" && D;
				else D = q, E = null, x = q === "xmlns" && "";
				I.localName = D, x !== !1 && (A == null && (A = {}, w = Object.create(w)), w[x] = A[x] = k, I.uri = r.XMLNS, m.startPrefixMapping(x, k));
			}
			for (var F = f.length; F--;) {
				I = f[F];
				var E = I.prefix;
				E && (E === "xml" && (I.uri = r.XML), E !== "xmlns" && (I.uri = w[E || ""]));
			}
			var z = S.indexOf(":");
			z > 0 ? (E = f.prefix = S.slice(0, z), D = f.localName = S.slice(z + 1)) : (E = null, D = f.localName = S);
			var re = f.uri = w[E || ""];
			if (m.startElement(re, D, S, f), f.closed) {
				if (m.endElement(re, D, S), A) for (E in A) Object.prototype.hasOwnProperty.call(A, E) && m.endPrefixMapping(E);
			} else return f.currentNSMap = w, f.localNSMap = A, !0;
		}
		function g(f, m, w, S, A) {
			if (/^(?:script|textarea)$/i.test(w)) {
				var I = f.indexOf("</" + w + ">", m), q = f.substring(m + 1, I);
				if (/[&<]/.test(q)) return /^script$/i.test(w) ? (A.characters(q, 0, q.length), I) : (q = q.replace(/&#?\w+;/g, S), A.characters(q, 0, q.length), I);
			}
			return m + 1;
		}
		function C(f, m, w, S) {
			var A = S[w];
			return A == null && (A = f.lastIndexOf("</" + w + ">"), A < m && (A = f.lastIndexOf("</" + w)), S[w] = A), A < m;
		}
		function _(f, m) {
			for (var w in f) Object.prototype.hasOwnProperty.call(f, w) && (m[w] = f[w]);
		}
		function P(f, m, w, S) {
			switch (f.charAt(m + 2)) {
				case "-": if (f.charAt(m + 3) === "-") {
					var A = f.indexOf("-->", m + 4);
					return A > m ? (w.comment(f, m + 4, A - m - 4), A + 3) : (S.error("Unclosed comment"), -1);
				} else return -1;
				default:
					if (f.substr(m + 3, 6) == "CDATA[") {
						var A = f.indexOf("]]>", m + 9);
						return w.startCDATA(), w.characters(f, m + 9, A - m - 9), w.endCDATA(), A + 3;
					}
					var I = $(f, m), q = I.length;
					if (q > 1 && /!doctype/i.test(I[0][0])) {
						var k = I[1][0], E = !1, D = !1;
						q > 3 && (/^public$/i.test(I[2][0]) ? (E = I[3][0], D = q > 4 && I[4][0]) : /^system$/i.test(I[2][0]) && (D = I[3][0]));
						var x = I[q - 1];
						return w.startDTD(k, E, D), w.endDTD(), x.index + x[0].length;
					}
			}
			return -1;
		}
		function V(f, m, w) {
			var S = f.indexOf("?>", m);
			if (S) {
				var A = f.substring(m, S).match(/^<\?(\S*)\s*([\s\S]*?)$/);
				return A ? (A[0].length, w.processingInstruction(A[1], A[2]), S + 2) : -1;
			}
			return -1;
		}
		function U() {
			this.attributeNames = {};
		}
		U.prototype = {
			setTagName: function(f) {
				if (!t.test(f)) throw new Error("invalid tagName:" + f);
				this.tagName = f;
			},
			addValue: function(f, m, w) {
				if (!t.test(f)) throw new Error("invalid attribute:" + f);
				this.attributeNames[f] = this.length, this[this.length++] = {
					qName: f,
					value: m,
					offset: w
				};
			},
			length: 0,
			getLocalName: function(f) {
				return this[f].localName;
			},
			getLocator: function(f) {
				return this[f].locator;
			},
			getQName: function(f) {
				return this[f].qName;
			},
			getURI: function(f) {
				return this[f].uri;
			},
			getValue: function(f) {
				return this[f].value;
			}
		};
		function $(f, m) {
			var w, S = [], A = /'[^']+'|"[^"]+"|[^\s<>\/=]+=?|(\/?\s*>|<)/g;
			for (A.lastIndex = m, A.exec(f); w = A.exec(f);) if (S.push(w), w[1]) return S;
		}
		e.XMLReader = N, e.ParseError = h;
	})), Gt = Le(((e) => {
		var r = Me(), t = jr(), n = zt(), a = Xt(), l = t.DOMImplementation, s = r.NAMESPACE, p = a.ParseError, v = a.XMLReader;
		function b(g) {
			return g.replace(/\r[\n\u0085]/g, `
`).replace(/[\r\u0085\u2028]/g, `
`);
		}
		function T(g) {
			this.options = g || { locator: {} };
		}
		T.prototype.parseFromString = function(g, C) {
			var _ = this.options, P = new v(), V = _.domBuilder || new N(), U = _.errorHandler, $ = _.locator, f = _.xmlns || {}, m = /\/x?html?$/.test(C), w = m ? n.HTML_ENTITIES : n.XML_ENTITIES;
			$ && V.setDocumentLocator($), P.errorHandler = h(U, V, $), P.domBuilder = _.domBuilder || V, m && (f[""] = s.HTML), f.xml = f.xml || s.XML;
			var S = _.normalizeLineEndings || b;
			return g && typeof g == "string" ? P.parse(S(g), f, w) : P.errorHandler.error("invalid doc source"), V.doc;
		};
		function h(g, C, _) {
			if (!g) {
				if (C instanceof N) return C;
				g = C;
			}
			var P = {}, V = g instanceof Function;
			_ = _ || {};
			function U($) {
				var f = g[$];
				!f && V && (f = g.length == 2 ? function(m) {
					g($, m);
				} : g), P[$] = f && function(m) {
					f("[xmldom " + $ + "]	" + m + j(_));
				} || function() {};
			}
			return U("warning"), U("error"), U("fatalError"), P;
		}
		function N() {
			this.cdata = !1;
		}
		function L(g, C) {
			C.lineNumber = g.lineNumber, C.columnNumber = g.columnNumber;
		}
		N.prototype = {
			startDocument: function() {
				this.doc = new l().createDocument(null, null, null), this.locator && (this.doc.documentURI = this.locator.systemId);
			},
			startElement: function(g, C, _, P) {
				var V = this.doc, U = V.createElementNS(g, _ || C), $ = P.length;
				M(this, U), this.currentElement = U, this.locator && L(this.locator, U);
				for (var f = 0; f < $; f++) {
					var g = P.getURI(f), m = P.getValue(f), _ = P.getQName(f), w = V.createAttributeNS(g, _);
					this.locator && L(P.getLocator(f), w), w.value = w.nodeValue = m, U.setAttributeNode(w);
				}
			},
			endElement: function(g, C, _) {
				var P = this.currentElement;
				P.tagName, this.currentElement = P.parentNode;
			},
			startPrefixMapping: function(g, C) {},
			endPrefixMapping: function(g) {},
			processingInstruction: function(g, C) {
				var _ = this.doc.createProcessingInstruction(g, C);
				this.locator && L(this.locator, _), M(this, _);
			},
			ignorableWhitespace: function(g, C, _) {},
			characters: function(g, C, _) {
				if (g = H.apply(this, arguments), g) {
					if (this.cdata) var P = this.doc.createCDATASection(g);
					else var P = this.doc.createTextNode(g);
					this.currentElement ? this.currentElement.appendChild(P) : /^\s*$/.test(g) && this.doc.appendChild(P), this.locator && L(this.locator, P);
				}
			},
			skippedEntity: function(g) {},
			endDocument: function() {
				this.doc.normalize();
			},
			setDocumentLocator: function(g) {
				(this.locator = g) && (g.lineNumber = 0);
			},
			comment: function(g, C, _) {
				g = H.apply(this, arguments);
				var P = this.doc.createComment(g);
				this.locator && L(this.locator, P), M(this, P);
			},
			startCDATA: function() {
				this.cdata = !0;
			},
			endCDATA: function() {
				this.cdata = !1;
			},
			startDTD: function(g, C, _) {
				var P = this.doc.implementation;
				if (P && P.createDocumentType) {
					var V = P.createDocumentType(g, C, _);
					this.locator && L(this.locator, V), M(this, V), this.doc.doctype = V;
				}
			},
			warning: function(g) {
				console.warn("[xmldom warning]	" + g, j(this.locator));
			},
			error: function(g) {
				console.error("[xmldom error]	" + g, j(this.locator));
			},
			fatalError: function(g) {
				throw new p(g, this.locator);
			}
		};
		function j(g) {
			if (g) return `
@` + (g.systemId || "") + "#[line:" + g.lineNumber + ",col:" + g.columnNumber + "]";
		}
		function H(g, C, _) {
			return typeof g == "string" ? g.substr(C, _) : g.length >= C + _ || C ? new java.lang.String(g, C, _) + "" : g;
		}
		"endDTD,startEntity,endEntity,attributeDecl,elementDecl,externalEntityDecl,internalEntityDecl,resolveEntity,getExternalSubset,notationDecl,unparsedEntityDecl".replace(/\w+/g, function(g) {
			N.prototype[g] = function() {
				return null;
			};
		});
		function M(g, C) {
			g.currentElement ? g.currentElement.appendChild(C) : g.doc.appendChild(C);
		}
		e.__DOMHandler = N, e.normalizeLineEndings = b, e.DOMParser = T;
	})), Yt = Le(((e) => {
		var r = jr();
		e.DOMImplementation = r.DOMImplementation, e.XMLSerializer = r.XMLSerializer, e.DOMParser = Gt().DOMParser;
	}))(), Wt = { createDocument: function(r) {
		return new Yt.DOMParser().parseFromString(r);
	} }, Vr = {}, Kt = (function(e, r, t, n, a) {
		var l = new Worker(Vr[r] || (Vr[r] = URL.createObjectURL(new Blob([e + ";addEventListener(\"error\",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})"], { type: "text/javascript" }))));
		return l.onmessage = function(s) {
			var p = s.data, v = p.$e$;
			if (v) {
				var b = new Error(v[0]);
				b.code = v[1], b.stack = v[2], a(b, null);
			} else a(null, p);
		}, l.postMessage(t, n), l;
	}), ie = Uint8Array, Oe = Uint16Array, Fr = Int32Array, gr = new ie([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		2,
		2,
		2,
		2,
		3,
		3,
		3,
		3,
		4,
		4,
		4,
		4,
		5,
		5,
		5,
		5,
		0,
		0,
		0,
		0
	]), dr = new ie([
		0,
		0,
		0,
		0,
		1,
		1,
		2,
		2,
		3,
		3,
		4,
		4,
		5,
		5,
		6,
		6,
		7,
		7,
		8,
		8,
		9,
		9,
		10,
		10,
		11,
		11,
		12,
		12,
		13,
		13,
		0,
		0
	]), $r = new ie([
		16,
		17,
		18,
		0,
		8,
		7,
		9,
		6,
		10,
		5,
		11,
		4,
		12,
		3,
		13,
		2,
		14,
		1,
		15
	]), Br = function(e, r) {
		for (var t = new Oe(31), n = 0; n < 31; ++n) t[n] = r += 1 << e[n - 1];
		for (var a = new Fr(t[30]), n = 1; n < 30; ++n) for (var l = t[n]; l < t[n + 1]; ++l) a[l] = l - t[n] << 5 | n;
		return {
			b: t,
			r: a
		};
	}, Hr = Br(gr, 2), yr = Hr.b, Qt = Hr.r;
	yr[28] = 258, Qt[258] = 28;
	for (var zr = Br(dr, 0), Xr = zr.b, Oo = zr.r, Je = new Oe(32768), X = 0; X < 32768; ++X) {
		var Te = (X & 43690) >> 1 | (X & 21845) << 1;
		Te = (Te & 52428) >> 2 | (Te & 13107) << 2, Te = (Te & 61680) >> 4 | (Te & 3855) << 4, Je[X] = ((Te & 65280) >> 8 | (Te & 255) << 8) >> 1;
	}
	for (var Pe = (function(e, r, t) {
		for (var n = e.length, a = 0, l = new Oe(r); a < n; ++a) e[a] && ++l[e[a] - 1];
		var s = new Oe(r);
		for (a = 1; a < r; ++a) s[a] = s[a - 1] + l[a - 1] << 1;
		var p;
		if (t) {
			p = new Oe(1 << r);
			var v = 15 - r;
			for (a = 0; a < n; ++a) if (e[a]) for (var b = a << 4 | e[a], T = r - e[a], h = s[e[a] - 1]++ << T, N = h | (1 << T) - 1; h <= N; ++h) p[Je[h] >> v] = b;
		} else for (p = new Oe(n), a = 0; a < n; ++a) e[a] && (p[a] = Je[s[e[a] - 1]++] >> 15 - e[a]);
		return p;
	}), Ue = new ie(288), X = 0; X < 144; ++X) Ue[X] = 8;
	for (var X = 144; X < 256; ++X) Ue[X] = 9;
	for (var X = 256; X < 280; ++X) Ue[X] = 7;
	for (var X = 280; X < 288; ++X) Ue[X] = 8;
	for (var Gr = new ie(32), X = 0; X < 32; ++X) Gr[X] = 5;
	var Zr = Pe(Ue, 9, 1), Yr = Pe(Gr, 5, 1), er = function(e) {
		for (var r = e[0], t = 1; t < e.length; ++t) e[t] > r && (r = e[t]);
		return r;
	}, ue = function(e, r, t) {
		var n = r / 8 | 0;
		return (e[n] | e[n + 1] << 8) >> (r & 7) & t;
	}, rr = function(e, r) {
		var t = r / 8 | 0;
		return (e[t] | e[t + 1] << 8 | e[t + 2] << 16) >> (r & 7);
	}, Wr = function(e) {
		return (e + 7) / 8 | 0;
	}, tr = function(e, r, t) {
		return (r == null || r < 0) && (r = 0), (t == null || t > e.length) && (t = e.length), new ie(e.subarray(r, t));
	}, Kr = [
		"unexpected EOF",
		"invalid block type",
		"invalid length/literal",
		"invalid distance",
		"stream finished",
		"no stream handler",
		,
		"no callback",
		"invalid UTF-8 data",
		"extra field too long",
		"date not in range 1980-2099",
		"filename too long",
		"stream finishing",
		"invalid zip data"
	], ee = function(e, r, t) {
		var n = new Error(r || Kr[e]);
		if (n.code = e, Error.captureStackTrace && Error.captureStackTrace(n, ee), !t) throw n;
		return n;
	}, Qr = function(e, r, t, n) {
		var a = e.length, l = n ? n.length : 0;
		if (!a || r.f && !r.l) return t || new ie(0);
		var s = !t, p = s || r.i != 2, v = r.i;
		s && (t = new ie(a * 3));
		var b = function(me) {
			var Q = t.length;
			if (me > Q) {
				var we = new ie(Math.max(Q * 2, me));
				we.set(t), t = we;
			}
		}, T = r.f || 0, h = r.p || 0, N = r.b || 0, L = r.l, j = r.d, H = r.m, M = r.n, g = a * 8;
		do {
			if (!L) {
				T = ue(e, h, 1);
				var C = ue(e, h + 1, 3);
				if (h += 3, C) if (C == 1) L = Zr, j = Yr, H = 9, M = 5;
				else if (C == 2) {
					var U = ue(e, h, 31) + 257, $ = ue(e, h + 10, 15) + 4, f = U + ue(e, h + 5, 31) + 1;
					h += 14;
					for (var m = new ie(f), w = new ie(19), S = 0; S < $; ++S) w[$r[S]] = ue(e, h + S * 3, 7);
					h += $ * 3;
					for (var A = er(w), I = (1 << A) - 1, q = Pe(w, A, 1), S = 0; S < f;) {
						var k = q[ue(e, h, I)];
						h += k & 15;
						var _ = k >> 4;
						if (_ < 16) m[S++] = _;
						else {
							var E = 0, D = 0;
							for (_ == 16 ? (D = 3 + ue(e, h, 3), h += 2, E = m[S - 1]) : _ == 17 ? (D = 3 + ue(e, h, 7), h += 3) : _ == 18 && (D = 11 + ue(e, h, 127), h += 7); D--;) m[S++] = E;
						}
					}
					var x = m.subarray(0, U), F = m.subarray(U);
					H = er(x), M = er(F), L = Pe(x, H, 1), j = Pe(F, M, 1);
				} else ee(1);
				else {
					var _ = Wr(h) + 4, P = e[_ - 4] | e[_ - 3] << 8, V = _ + P;
					if (V > a) {
						v && ee(0);
						break;
					}
					p && b(N + P), t.set(e.subarray(_, V), N), r.b = N += P, r.p = h = V * 8, r.f = T;
					continue;
				}
				if (h > g) {
					v && ee(0);
					break;
				}
			}
			p && b(N + 131072);
			for (var z = (1 << H) - 1, re = (1 << M) - 1, ye = h;; ye = h) {
				var E = L[rr(e, h) & z], Z = E >> 4;
				if (h += E & 15, h > g) {
					v && ee(0);
					break;
				}
				if (E || ee(2), Z < 256) t[N++] = Z;
				else if (Z == 256) {
					ye = h, L = null;
					break;
				} else {
					var Y = Z - 254;
					if (Z > 264) {
						var S = Z - 257, fe = gr[S];
						Y = ue(e, h, (1 << fe) - 1) + yr[S], h += fe;
					}
					var be = j[rr(e, h) & re], R = be >> 4;
					be || ee(3), h += be & 15;
					var F = Xr[R];
					if (R > 3) {
						var fe = dr[R];
						F += rr(e, h) & (1 << fe) - 1, h += fe;
					}
					if (h > g) {
						v && ee(0);
						break;
					}
					p && b(N + 131072);
					var oe = N + Y;
					if (N < F) {
						var pe = l - F, G = Math.min(F, oe);
						for (pe + N < 0 && ee(3); N < G; ++N) t[N] = n[pe + N];
					}
					for (; N < oe; ++N) t[N] = t[N - F];
				}
			}
			r.l = L, r.p = ye, r.b = N, r.f = T, L && (T = 1, r.m = H, r.d = j, r.n = M);
		} while (!T);
		return N != t.length && s ? tr(t, 0, N) : t.subarray(0, N);
	}, Jt = new ie(0), en = function(e, r) {
		var t = {};
		for (var n in e) t[n] = e[n];
		for (var n in r) t[n] = r[n];
		return t;
	}, Jr = function(e, r, t) {
		for (var n = e(), a = e.toString(), l = a.slice(a.indexOf("[") + 1, a.lastIndexOf("]")).replace(/\s+/g, "").split(","), s = 0; s < n.length; ++s) {
			var p = n[s], v = l[s];
			if (typeof p == "function") {
				r += ";" + v + "=";
				var b = p.toString();
				if (p.prototype) if (b.indexOf("[native code]") != -1) {
					var T = b.indexOf(" ", 8) + 1;
					r += b.slice(T, b.indexOf("(", T));
				} else {
					r += b;
					for (var h in p.prototype) r += ";" + v + ".prototype." + h + "=" + p.prototype[h].toString();
				}
				else r += b;
			} else t[v] = p;
		}
		return r;
	}, nr = [], rn = function(e) {
		var r = [];
		for (var t in e) e[t].buffer && r.push((e[t] = new e[t].constructor(e[t])).buffer);
		return r;
	}, tn = function(e, r, t, n) {
		if (!nr[t]) {
			for (var a = "", l = {}, s = e.length - 1, p = 0; p < s; ++p) a = Jr(e[p], a, l);
			nr[t] = {
				c: Jr(e[s], a, l),
				e: l
			};
		}
		var v = en({}, nr[t].e);
		return Kt(nr[t].c + ";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage=" + r.toString() + "}", t, v, rn(v), n);
	}, nn = function() {
		return [
			ie,
			Oe,
			Fr,
			gr,
			dr,
			$r,
			yr,
			Xr,
			Zr,
			Yr,
			Je,
			Kr,
			Pe,
			er,
			ue,
			rr,
			Wr,
			tr,
			ee,
			Qr,
			wr,
			et,
			rt
		];
	}, et = function(e) {
		return postMessage(e, [e.buffer]);
	}, rt = function(e) {
		return e && {
			out: e.size && new ie(e.size),
			dictionary: e.dictionary
		};
	}, on = function(e, r, t, n, a, l) {
		var s = tn(t, n, a, function(p, v) {
			s.terminate(), l(p, v);
		});
		return s.postMessage([e, r], r.consume ? [e.buffer] : []), function() {
			s.terminate();
		};
	}, ve = function(e, r) {
		return e[r] | e[r + 1] << 8;
	}, se = function(e, r) {
		return (e[r] | e[r + 1] << 8 | e[r + 2] << 16 | e[r + 3] << 24) >>> 0;
	}, br = function(e, r) {
		return se(e, r) + se(e, r + 4) * 4294967296;
	};
	function an(e, r, t) {
		return t || (t = r, r = {}), typeof t != "function" && ee(7), on(e, r, [nn], function(n) {
			return et(wr(n.data[0], rt(n.data[1])));
		}, 1, t);
	}
	function wr(e, r) {
		return Qr(e, { i: 2 }, r && r.out, r && r.dictionary);
	}
	var Er = typeof TextDecoder < "u" && new TextDecoder();
	try {
		Er.decode(Jt, { stream: !0 });
	} catch {}
	var sn = function(e) {
		for (var r = "", t = 0;;) {
			var n = e[t++], a = (n > 127) + (n > 223) + (n > 239);
			if (t + a > e.length) return {
				s: r,
				r: tr(e, t - 1)
			};
			a ? a == 3 ? (n = ((n & 15) << 18 | (e[t++] & 63) << 12 | (e[t++] & 63) << 6 | e[t++] & 63) - 65536, r += String.fromCharCode(55296 | n >> 10, 56320 | n & 1023)) : a & 1 ? r += String.fromCharCode((n & 31) << 6 | e[t++] & 63) : r += String.fromCharCode((n & 15) << 12 | (e[t++] & 63) << 6 | e[t++] & 63) : r += String.fromCharCode(n);
		}
	};
	function tt(e, r) {
		if (r) {
			for (var t = "", n = 0; n < e.length; n += 16384) t += String.fromCharCode.apply(null, e.subarray(n, n + 16384));
			return t;
		} else {
			if (Er) return Er.decode(e);
			var a = sn(e), l = a.s, t = a.r;
			return t.length && ee(8), l;
		}
	}
	var ln = function(e, r) {
		return r + 30 + ve(e, r + 26) + ve(e, r + 28);
	}, cn = function(e, r, t) {
		var n = ve(e, r + 28), a = ve(e, r + 30), l = tt(e.subarray(r + 46, r + 46 + n), !(ve(e, r + 8) & 2048)), s = r + 46 + n, p = fn(e, s, a, t, se(e, r + 20), se(e, r + 24), se(e, r + 42)), v = p[0], b = p[1], T = p[2];
		return [
			ve(e, r + 10),
			v,
			b,
			l,
			s + a + ve(e, r + 32),
			T
		];
	}, fn = function(e, r, t, n, a, l, s) {
		var p = a == 4294967295, v = l == 4294967295, b = s == 4294967295, T = r + t, h = p + v + b;
		if (n && h) {
			for (; r + 4 < T; r += 4 + ve(e, r + 2)) if (ve(e, r) == 1) return [
				p ? br(e, r + 4 + 8 * v) : a,
				v ? br(e, r + 4) : l,
				b ? br(e, r + 4 + 8 * (v + p)) : s,
				1
			];
			n < 2 && ee(13);
		}
		return [
			a,
			l,
			s,
			0
		];
	}, nt = typeof queueMicrotask == "function" ? queueMicrotask : typeof setTimeout == "function" ? setTimeout : function(e) {
		e();
	};
	function pn(e, r, t) {
		t || (t = r, r = {}), typeof t != "function" && ee(7);
		var n = [], a = function() {
			for (var M = 0; M < n.length; ++M) n[M]();
		}, l = {}, s = function(M, g) {
			nt(function() {
				t(M, g);
			});
		};
		nt(function() {
			s = t;
		});
		for (var p = e.length - 22; se(e, p) != 101010256; --p) if (!p || e.length - p > 65558) return s(ee(13, 0, 1), null), a;
		var v = ve(e, p + 8);
		if (v) {
			var b = v, T = se(e, p + 16), h = se(e, p - 20) == 117853008;
			if (h) {
				var N = se(e, p - 12);
				h = se(e, N) == 101075792, h && (b = v = se(e, N + 32), T = se(e, N + 48));
			}
			for (var L = r && r.filter, j = function(M) {
				var g = cn(e, T, h), C = g[0], _ = g[1], P = g[2], V = g[3], U = g[4], $ = g[5], f = ln(e, $);
				T = U;
				var m = function(S, A) {
					S ? (a(), s(S, null)) : (A && (l[V] = A), --v || s(null, l));
				};
				if (!L || L({
					name: V,
					size: _,
					originalSize: P,
					compression: C
				})) if (!C) m(null, tr(e, f, f + _));
				else if (C == 8) {
					var w = e.subarray(f, f + _);
					if (P < 524288 || _ > .8 * P) try {
						m(null, wr(w, { out: new ie(P) }));
					} catch (S) {
						m(S, null);
					}
					else n.push(an(w, { size: P }, m));
				} else m(ee(14, "unknown compression type " + C, 1), null);
				else m(null, null);
			}, H = 0; H < b; ++H) j(H);
		} else s(null, {});
		return a;
	}
	function mn(e, r) {
		return hn(e, r, vn, !0);
	}
	function hn(e) {
		var r = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).filter, t = arguments.length > 2 ? arguments[2] : void 0;
		return arguments.length > 3 && arguments[3], t(new Uint8Array(e), { filter: function(a) {
			return r ? r({ path: a.name }) : !0;
		} });
	}
	function vn(e) {
		return new Promise(function(r, t) {
			pn(e, function(n, a) {
				n ? t(n) : r(a);
			});
		});
	}
	function gn(e) {
		for (var r = {}, t = 0, n = Object.keys(e); t < n.length; t++) {
			var a = n[t];
			r[a] = tt(e[a]);
		}
		return r;
	}
	function dn(e) {
		var r = e.path;
		return r.endsWith(".xml") || r.endsWith(".xml.rels");
	}
	function yn(e) {
		return e instanceof File || e instanceof Blob ? e.arrayBuffer().then(it) : Promise.resolve(e).then(it);
	}
	function it(e) {
		return mn(e, { filter: dn }).then(gn);
	}
	function ge(e, r) {
		for (var t = 0; t < e.childNodes.length;) {
			var n = e.childNodes[t];
			if (n.nodeType === 1 && Ae(n) === r) return n;
			t++;
		}
	}
	function je(e, r) {
		for (var t = [], n = 0; n < e.childNodes.length;) {
			var a = e.childNodes[n];
			a.nodeType === 1 && Ae(a) === r && t.push(a), n++;
		}
		return t;
	}
	function ir(e, r, t) {
		for (var n = 0; n < e.childNodes.length;) {
			var a = e.childNodes[n];
			r ? a.nodeType === 1 && Ae(a) === r && t(a, n) : t(a, n), n++;
		}
	}
	function bn(e, r, t) {
		var n = [];
		return ir(e, r, function(a, l) {
			n.push(t(a, l));
		}), n;
	}
	var wn = /.+\:/;
	function Ae(e) {
		return e.tagName.replace(wn, "");
	}
	function En(e) {
		return e.nodeType === 1;
	}
	function ot(e) {
		for (var r = 0; r < e.childNodes.length;) {
			if (En(e.childNodes[r])) return e.childNodes[r];
			r++;
		}
	}
	function at(e) {
		if (e.nodeType !== 1) return e.textContent;
		for (var r = "<" + Ae(e), t = 0; t < e.attributes.length;) r += " " + e.attributes[t].name + "=\"" + e.attributes[t].value + "\"", t++;
		r += ">";
		for (var n = 0; n < e.childNodes.length;) r += at(e.childNodes[n]), n++;
		return r += "</" + Ae(e) + ">", r;
	}
	function Tn(e) {
		var r = e.documentElement, t = ge(r, "sheetData"), n = [];
		return ir(t, "row", function(a) {
			ir(a, "c", function(l) {
				n.push(l);
			});
		}), n;
	}
	function Sn(e, r) {
		return ge(r, "v");
	}
	function Nn(e, r) {
		var t = ot(r);
		if (t && Ae(t) === "is") {
			var n = ot(t);
			if (n && Ae(n) === "t") return n.textContent;
		}
	}
	function On(e) {
		var r = e.documentElement, t = ge(r, "dimension");
		if (t) return t.getAttribute("ref");
	}
	function An(e) {
		var r = e.documentElement, t = ge(r, "cellStyleXfs");
		return t ? je(t, "xf") : [];
	}
	function Dn(e) {
		var r = e.documentElement, t = ge(r, "cellXfs");
		return t ? je(t, "xf") : [];
	}
	function _n(e) {
		var r = e.documentElement, t = ge(r, "numFmts");
		return t ? je(t, "numFmt") : [];
	}
	function In(e) {
		var r = e.documentElement;
		return bn(r, "si", function(t) {
			var n = ge(t, "t");
			if (n) return n.textContent;
			var a = "";
			return ir(t, "r", function(l) {
				a += ge(l, "t").textContent;
			}), a;
		});
	}
	function xn(e) {
		var r = e.documentElement;
		return ge(r, "workbookPr");
	}
	function Rn(e) {
		var r = e.documentElement;
		return je(r, "Relationship");
	}
	function Ln(e) {
		var r = e.documentElement;
		return je(ge(r, "sheets"), "sheet");
	}
	function Pn(e, r) {
		var t = r.createDocument(e), n = {}, a = xn(t);
		return a && a.getAttribute("date1904") === "1" && (n.epoch1904 = !0), n.sheets = [], Ln(t).forEach(function(s) {
			s.getAttribute("name") && n.sheets.push({
				id: s.getAttribute("sheetId"),
				name: s.getAttribute("name"),
				relationId: s.getAttribute("r:id")
			});
		}), n;
	}
	function Cn(e, r) {
		var t = r.createDocument(e), n = {
			sheets: {},
			sharedStrings: void 0,
			styles: void 0
		};
		return Rn(t).forEach(function(l) {
			var s = l.getAttribute("Target");
			switch (l.getAttribute("Type")) {
				case "http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles":
					n.styles = Tr(s);
					break;
				case "http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings":
					n.sharedStrings = Tr(s);
					break;
				case "http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet": n.sheets[l.getAttribute("Id")] = Tr(s);
			}
		}), n;
	}
	function Tr(e) {
		return e[0] === "/" ? e.slice(1) : "xl/" + e;
	}
	function Ve(e) {
		"@babel/helpers - typeof";
		return Ve = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(r) {
			return typeof r;
		} : function(r) {
			return r && typeof Symbol == "function" && r.constructor === Symbol && r !== Symbol.prototype ? "symbol" : typeof r;
		}, Ve(e);
	}
	function ut(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var n = Object.getOwnPropertySymbols(e);
			r && (n = n.filter(function(a) {
				return Object.getOwnPropertyDescriptor(e, a).enumerable;
			})), t.push.apply(t, n);
		}
		return t;
	}
	function st(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = arguments[r] != null ? arguments[r] : {};
			r % 2 ? ut(Object(t), !0).forEach(function(n) {
				qn(e, n, t[n]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ut(Object(t)).forEach(function(n) {
				Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(t, n));
			});
		}
		return e;
	}
	function qn(e, r, t) {
		return r = kn(r), r in e ? Object.defineProperty(e, r, {
			value: t,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = t, e;
	}
	function kn(e) {
		var r = Mn(e, "string");
		return Ve(r) === "symbol" ? r : String(r);
	}
	function Mn(e, r) {
		if (Ve(e) !== "object" || e === null) return e;
		var t = e[Symbol.toPrimitive];
		if (t !== void 0) {
			var n = t.call(e, r || "default");
			if (Ve(n) !== "object") return n;
			throw new TypeError("@@toPrimitive must return a primitive value.");
		}
		return (r === "string" ? String : Number)(e);
	}
	function Un(e, r) {
		if (!e) return {};
		var t = r.createDocument(e), n = An(t).map(Sr), a = _n(t).map(jn).reduce(function(l, s) {
			return l[s.id] = s, l;
		}, []);
		return Dn(t).map(function(s) {
			return s.hasAttribute("xfId") ? st(st({}, n[s.xfId]), Sr(s, a)) : Sr(s, a);
		});
	}
	function jn(e) {
		return {
			id: e.getAttribute("numFmtId"),
			template: e.getAttribute("formatCode")
		};
	}
	function Sr(e, r) {
		var t = {};
		if (e.hasAttribute("numFmtId")) {
			var n = e.getAttribute("numFmtId");
			r[n] ? t.numberFormat = r[n] : t.numberFormat = { id: n };
		}
		return t;
	}
	function Vn(e, r) {
		return e ? In(r.createDocument(e)) : [];
	}
	function lt(e, r) {
		return r && r.epoch1904 && (e += 1462), new Date(Math.round((e - 25569) * 24 * 36e5));
	}
	function Fn(e, r) {
		var t = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t) return (t = t.call(e)).next.bind(t);
		if (Array.isArray(e) || (t = $n(e)) || r && e && typeof e.length == "number") {
			t && (e = t);
			var n = 0;
			return function() {
				return n >= e.length ? { done: !0 } : {
					done: !1,
					value: e[n++]
				};
			};
		}
		throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function $n(e, r) {
		if (e) {
			if (typeof e == "string") return ct(e, r);
			var t = Object.prototype.toString.call(e).slice(8, -1);
			if (t === "Object" && e.constructor && (t = e.constructor.name), t === "Map" || t === "Set") return Array.from(e);
			if (t === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)) return ct(e, r);
		}
	}
	function ct(e, r) {
		(r == null || r > e.length) && (r = e.length);
		for (var t = 0, n = new Array(r); t < r; t++) n[t] = e[t];
		return n;
	}
	function Bn(e, r, t) {
		if (e) {
			var n = r[e];
			if (!n) throw new Error("Cell style not found: ".concat(e));
			if (!n.numberFormat) return !1;
			if (Hn.indexOf(Number(n.numberFormat.id)) >= 0 || t.dateFormat && n.numberFormat.template === t.dateFormat || t.smartDateParser !== !1 && n.numberFormat.template && Gn(n.numberFormat.template)) return !0;
		}
	}
	var Hn = [
		14,
		15,
		16,
		17,
		18,
		19,
		20,
		21,
		22,
		27,
		30,
		36,
		45,
		46,
		47,
		50,
		57
	], zn = /^\[\$-414\]/, Xn = /;@$/;
	function Gn(e) {
		e = e.toLowerCase(), e = e.replace(zn, ""), e = e.replace(Xn, "");
		for (var r = Fn(e.split(/\W+/)), t; !(t = r()).done;) {
			var n = t.value;
			if (Zn.indexOf(n) < 0) return !1;
		}
		return !0;
	}
	var Zn = [
		"ss",
		"mm",
		"h",
		"hh",
		"am",
		"pm",
		"d",
		"dd",
		"m",
		"mm",
		"mmm",
		"mmmm",
		"yy",
		"yyyy",
		"e"
	];
	function Yn(e, r, t) {
		var n = t.getInlineStringValue, a = t.getInlineStringXml, l = t.getStyleId, s = t.styles, p = t.values, v = t.properties, b = t.options;
		switch (r || (r = "n"), r) {
			case "str":
				e = Nr(e, b);
				break;
			case "inlineStr":
				if (e = n(), e === void 0) throw new Error("Unsupported \"inline string\" cell value structure: ".concat(a()));
				e = Nr(e, b);
				break;
			case "s":
				var T = Number(e);
				if (isNaN(T)) throw new Error("Invalid \"shared\" string index: ".concat(e));
				if (T >= p.length) throw new Error("An out-of-bounds \"shared\" string index: ".concat(e));
				e = p[T], e = Nr(e, b);
				break;
			case "b":
				if (e === "1") e = !0;
				else if (e === "0") e = !1;
				else throw new Error("Unsupported \"boolean\" cell value: ".concat(e));
				break;
			case "z":
				e = void 0;
				break;
			case "e":
				e = Wn(e);
				break;
			case "d":
				if (e === void 0) break;
				var h = new Date(e);
				if (isNaN(h.valueOf())) throw new Error("Unsupported \"date\" cell value: ".concat(e));
				e = h;
				break;
			case "n":
				if (e === void 0) break;
				Bn(l(), s, b) ? (e = ft(e), e = lt(e, v)) : e = (b.parseNumber || ft)(e);
				break;
			default: throw new TypeError("Cell type not supported: ".concat(r));
		}
		return e === void 0 && (e = null), e;
	}
	function Wn(e) {
		switch (e) {
			case 0: return "#NULL!";
			case 7: return "#DIV/0!";
			case 15: return "#VALUE!";
			case 23: return "#REF!";
			case 29: return "#NAME?";
			case 36: return "#NUM!";
			case 42: return "#N/A";
			case 43: return "#GETTING_DATA";
			default: return "#ERROR_".concat(e);
		}
	}
	function Nr(e, r) {
		return r.trim !== !1 && (e = e.trim()), e === "" && (e = void 0), e;
	}
	function ft(e) {
		var r = Number(e);
		if (isNaN(r)) throw new Error("Invalid \"numeric\" cell value: ".concat(e));
		return r;
	}
	var Kn = [
		"",
		"A",
		"B",
		"C",
		"D",
		"E",
		"F",
		"G",
		"H",
		"I",
		"J",
		"K",
		"L",
		"M",
		"N",
		"O",
		"P",
		"Q",
		"R",
		"S",
		"T",
		"U",
		"V",
		"W",
		"X",
		"Y",
		"Z"
	];
	function Qn(e) {
		var r = function(b, T) {
			return b - T;
		}, t = e.map(function(v) {
			return v.row;
		}).sort(r), n = e.map(function(v) {
			return v.column;
		}).sort(r), a = t[0], l = t[t.length - 1], s = n[0], p = n[n.length - 1];
		return [{
			row: a,
			column: s
		}, {
			row: l,
			column: p
		}];
	}
	function Jn(e) {
		for (var r = 0, t = 0; t < e.length;) r *= 26, r += Kn.indexOf(e[t]), t++;
		return r;
	}
	function pt(e) {
		return e = e.split(/(\d+)/), [parseInt(e[1]), Jn(e[0].trim())];
	}
	function ei(e, r, t, n, a, l, s) {
		var p = pt(e.getAttribute("r")), v = Sn(r, e), b = v && v.textContent, T;
		return e.hasAttribute("t") && (T = e.getAttribute("t")), {
			row: p[0],
			column: p[1],
			value: Yn(b, T, {
				getInlineStringValue: function() {
					return Nn(r, e);
				},
				getInlineStringXml: function() {
					return at(e);
				},
				getStyleId: function() {
					return e.getAttribute("s");
				},
				styles: a,
				values: n,
				properties: l,
				options: s
			})
		};
	}
	function ri(e, r, t, n, a, l) {
		var s = Tn(e);
		return s.length === 0 ? [] : s.map(function(p) {
			return ei(p, e, r, t, n, a, l);
		});
	}
	function ti(e, r) {
		return ai(e) || oi(e, r) || ii(e, r) || ni();
	}
	function ni() {
		throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function ii(e, r) {
		if (e) {
			if (typeof e == "string") return mt(e, r);
			var t = Object.prototype.toString.call(e).slice(8, -1);
			if (t === "Object" && e.constructor && (t = e.constructor.name), t === "Map" || t === "Set") return Array.from(e);
			if (t === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)) return mt(e, r);
		}
	}
	function mt(e, r) {
		(r == null || r > e.length) && (r = e.length);
		for (var t = 0, n = new Array(r); t < r; t++) n[t] = e[t];
		return n;
	}
	function oi(e, r) {
		var t = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t != null) {
			var n, a, l, s, p = [], v = !0, b = !1;
			try {
				if (l = (t = t.call(e)).next, r === 0) {
					if (Object(t) !== t) return;
					v = !1;
				} else for (; !(v = (n = l.call(t)).done) && (p.push(n.value), p.length !== r); v = !0);
			} catch (T) {
				b = !0, a = T;
			} finally {
				try {
					if (!v && t.return != null && (s = t.return(), Object(s) !== s)) return;
				} finally {
					if (b) throw a;
				}
			}
			return p;
		}
	}
	function ai(e) {
		if (Array.isArray(e)) return e;
	}
	function ui(e) {
		var r = On(e);
		if (r) return r = r.split(":").map(pt).map(function(t) {
			var n = ti(t, 2);
			return {
				row: n[0],
				column: n[1]
			};
		}), r.length === 1 && (r = [r[0], r[0]]), r;
	}
	function si(e, r, t, n, a, l) {
		var s = r.createDocument(e), p = ri(s, r, t, n, a, l);
		return {
			cells: p,
			dimensions: ui(s) || Qn(p)
		};
	}
	function li(e, r) {
		var t = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t) return (t = t.call(e)).next.bind(t);
		if (Array.isArray(e) || (t = ci(e)) || r && e && typeof e.length == "number") {
			t && (e = t);
			var n = 0;
			return function() {
				return n >= e.length ? { done: !0 } : {
					done: !1,
					value: e[n++]
				};
			};
		}
		throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function ci(e, r) {
		if (e) {
			if (typeof e == "string") return ht(e, r);
			var t = Object.prototype.toString.call(e).slice(8, -1);
			if (t === "Object" && e.constructor && (t = e.constructor.name), t === "Map" || t === "Set") return Array.from(e);
			if (t === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)) return ht(e, r);
		}
	}
	function ht(e, r) {
		(r == null || r > e.length) && (r = e.length);
		for (var t = 0, n = new Array(r); t < r; t++) n[t] = e[t];
		return n;
	}
	function fi(e) {
		for (var r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}, t = r.rowIndexSourceMap, n = r.accessor, a = n === void 0 ? function(h) {
			return h;
		} : n, l = r.onlyTrimAtTheEnd, s = e.length - 1; s >= 0;) {
			for (var p = !0, v = li(e[s]), b; !(b = v()).done;) {
				var T = b.value;
				if (a(T) !== null) {
					p = !1;
					break;
				}
			}
			if (p) e.splice(s, 1), t && t.splice(s, 1);
			else if (l) break;
			s--;
		}
		return e;
	}
	function pi(e, r) {
		var t = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t) return (t = t.call(e)).next.bind(t);
		if (Array.isArray(e) || (t = mi(e)) || r && e && typeof e.length == "number") {
			t && (e = t);
			var n = 0;
			return function() {
				return n >= e.length ? { done: !0 } : {
					done: !1,
					value: e[n++]
				};
			};
		}
		throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function mi(e, r) {
		if (e) {
			if (typeof e == "string") return vt(e, r);
			var t = Object.prototype.toString.call(e).slice(8, -1);
			if (t === "Object" && e.constructor && (t = e.constructor.name), t === "Map" || t === "Set") return Array.from(e);
			if (t === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)) return vt(e, r);
		}
	}
	function vt(e, r) {
		(r == null || r > e.length) && (r = e.length);
		for (var t = 0, n = new Array(r); t < r; t++) n[t] = e[t];
		return n;
	}
	function hi(e) {
		for (var r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}, t = r.accessor, n = t === void 0 ? function(h) {
			return h;
		} : t, a = r.onlyTrimAtTheEnd, l = e[0].length - 1; l >= 0;) {
			for (var s = !0, p = pi(e), v; !(v = p()).done;) {
				var b = v.value;
				if (n(b[l]) !== null) {
					s = !1;
					break;
				}
			}
			if (s) for (var T = 0; T < e.length;) e[T].splice(l, 1), T++;
			else if (a) break;
			l--;
		}
		return e;
	}
	function vi(e, r) {
		var t = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t) return (t = t.call(e)).next.bind(t);
		if (Array.isArray(e) || (t = gt(e)) || r && e && typeof e.length == "number") {
			t && (e = t);
			var n = 0;
			return function() {
				return n >= e.length ? { done: !0 } : {
					done: !1,
					value: e[n++]
				};
			};
		}
		throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function gi(e, r) {
		return bi(e) || yi(e, r) || gt(e, r) || di();
	}
	function di() {
		throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function gt(e, r) {
		if (e) {
			if (typeof e == "string") return dt(e, r);
			var t = Object.prototype.toString.call(e).slice(8, -1);
			if (t === "Object" && e.constructor && (t = e.constructor.name), t === "Map" || t === "Set") return Array.from(e);
			if (t === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)) return dt(e, r);
		}
	}
	function dt(e, r) {
		(r == null || r > e.length) && (r = e.length);
		for (var t = 0, n = new Array(r); t < r; t++) n[t] = e[t];
		return n;
	}
	function yi(e, r) {
		var t = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t != null) {
			var n, a, l, s, p = [], v = !0, b = !1;
			try {
				if (l = (t = t.call(e)).next, r === 0) {
					if (Object(t) !== t) return;
					v = !1;
				} else for (; !(v = (n = l.call(t)).done) && (p.push(n.value), p.length !== r); v = !0);
			} catch (T) {
				b = !0, a = T;
			} finally {
				try {
					if (!v && t.return != null && (s = t.return(), Object(s) !== s)) return;
				} finally {
					if (b) throw a;
				}
			}
			return p;
		}
	}
	function bi(e) {
		if (Array.isArray(e)) return e;
	}
	function wi(e, r) {
		var t = e.dimensions, n = e.cells;
		if (n.length === 0) return [];
		var a = gi(t, 2);
		a[0];
		for (var l = a[1], s = l.column, p = l.row, v = new Array(p), b = 0; b < p;) {
			v[b] = new Array(s);
			for (var T = 0; T < s;) v[b][T] = null, T++;
			b++;
		}
		for (var h = vi(n), N; !(N = h()).done;) {
			var L = N.value, j = L.row - 1, H = L.column - 1;
			H < s && j < p && (v[j][H] = L.value);
		}
		var M = r.rowIndexSourceMap;
		if (M) for (var g = 0; g < v.length;) M[g] = g, g++;
		return v = fi(hi(v, { onlyTrimAtTheEnd: !0 }), {
			onlyTrimAtTheEnd: !0,
			rowIndexSourceMap: M
		}), r.transformData && (v = r.transformData(v)), v;
	}
	function Fe(e) {
		"@babel/helpers - typeof";
		return Fe = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(r) {
			return typeof r;
		} : function(r) {
			return r && typeof Symbol == "function" && r.constructor === Symbol && r !== Symbol.prototype ? "symbol" : typeof r;
		}, Fe(e);
	}
	function Ei(e, r) {
		var t = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t) return (t = t.call(e)).next.bind(t);
		if (Array.isArray(e) || (t = Ti(e)) || r && e && typeof e.length == "number") {
			t && (e = t);
			var n = 0;
			return function() {
				return n >= e.length ? { done: !0 } : {
					done: !1,
					value: e[n++]
				};
			};
		}
		throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function Ti(e, r) {
		if (e) {
			if (typeof e == "string") return yt(e, r);
			var t = Object.prototype.toString.call(e).slice(8, -1);
			if (t === "Object" && e.constructor && (t = e.constructor.name), t === "Map" || t === "Set") return Array.from(e);
			if (t === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)) return yt(e, r);
		}
	}
	function yt(e, r) {
		(r == null || r > e.length) && (r = e.length);
		for (var t = 0, n = new Array(r); t < r; t++) n[t] = e[t];
		return n;
	}
	function bt(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var n = Object.getOwnPropertySymbols(e);
			r && (n = n.filter(function(a) {
				return Object.getOwnPropertyDescriptor(e, a).enumerable;
			})), t.push.apply(t, n);
		}
		return t;
	}
	function wt(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = arguments[r] != null ? arguments[r] : {};
			r % 2 ? bt(Object(t), !0).forEach(function(n) {
				Si(e, n, t[n]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : bt(Object(t)).forEach(function(n) {
				Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(t, n));
			});
		}
		return e;
	}
	function Si(e, r, t) {
		return r = Ni(r), r in e ? Object.defineProperty(e, r, {
			value: t,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = t, e;
	}
	function Ni(e) {
		var r = Oi(e, "string");
		return Fe(r) === "symbol" ? r : String(r);
	}
	function Oi(e, r) {
		if (Fe(e) !== "object" || e === null) return e;
		var t = e[Symbol.toPrimitive];
		if (t !== void 0) {
			var n = t.call(e, r || "default");
			if (Fe(n) !== "object") return n;
			throw new TypeError("@@toPrimitive must return a primitive value.");
		}
		return (r === "string" ? String : Number)(e);
	}
	function Ai(e, r) {
		var t = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		t.sheet || (t = wt({ sheet: 1 }, t));
		var n = function(N) {
			if (!e[N]) throw new Error("\"".concat(N, "\" file not found inside the *.xlsx file zip archive"));
			return e[N];
		}, a = Cn(n("xl/_rels/workbook.xml.rels"), r), l = a.sharedStrings ? Vn(n(a.sharedStrings), r) : [], s = a.styles ? Un(n(a.styles), r) : {}, p = Pn(n("xl/workbook.xml"), r);
		if (t.getSheets) return p.sheets.map(function(h) {
			return { name: h.name };
		});
		var v = Di(t.sheet, p.sheets);
		if (!v || !a.sheets[v]) throw _i(t.sheet, p.sheets);
		var b = si(n(a.sheets[v]), r, l, s, p, t);
		t = wt({ rowIndexSourceMap: [] }, t);
		var T = wi(b, t);
		return t.properties ? {
			data: T,
			properties: p
		} : T;
	}
	function Di(e, r) {
		if (typeof e == "number") {
			var t = r[e - 1];
			return t && t.relationId;
		}
		for (var n = Ei(r), a; !(a = n()).done;) {
			var l = a.value;
			if (l.name === e) return l.relationId;
		}
	}
	function _i(e, r) {
		var t = r && r.map(function(n, a) {
			return "\"".concat(n.name, "\" (#").concat(a + 1, ")");
		}).join(", ");
		return new Error("Sheet ".concat(typeof e == "number" ? "#" + e : "\"" + e + "\"", " not found in the *.xlsx file.").concat(r ? " Available sheets: " + t + "." : ""));
	}
	function Ce(e) {
		"@babel/helpers - typeof";
		return Ce = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(r) {
			return typeof r;
		} : function(r) {
			return r && typeof Symbol == "function" && r.constructor === Symbol && r !== Symbol.prototype ? "symbol" : typeof r;
		}, Ce(e);
	}
	function Et(e, r) {
		for (var t = 0; t < r.length; t++) {
			var n = r[t];
			n.enumerable = n.enumerable || !1, n.configurable = !0, "value" in n && (n.writable = !0), Object.defineProperty(e, xi(n.key), n);
		}
	}
	function Ii(e, r, t) {
		return r && Et(e.prototype, r), t && Et(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e;
	}
	function xi(e) {
		var r = Ri(e, "string");
		return Ce(r) === "symbol" ? r : String(r);
	}
	function Ri(e, r) {
		if (Ce(e) !== "object" || e === null) return e;
		var t = e[Symbol.toPrimitive];
		if (t !== void 0) {
			var n = t.call(e, r || "default");
			if (Ce(n) !== "object") return n;
			throw new TypeError("@@toPrimitive must return a primitive value.");
		}
		return (r === "string" ? String : Number)(e);
	}
	function Li(e, r) {
		if (!(e instanceof r)) throw new TypeError("Cannot call a class as a function");
	}
	function Pi(e, r) {
		if (typeof r != "function" && r !== null) throw new TypeError("Super expression must either be null or a function");
		e.prototype = Object.create(r && r.prototype, { constructor: {
			value: e,
			writable: !0,
			configurable: !0
		} }), Object.defineProperty(e, "prototype", { writable: !1 }), r && $e(e, r);
	}
	function Ci(e) {
		var r = Tt();
		return function() {
			var n = Be(e), a;
			if (r) {
				var l = Be(this).constructor;
				a = Reflect.construct(n, arguments, l);
			} else a = n.apply(this, arguments);
			return qi(this, a);
		};
	}
	function qi(e, r) {
		if (r && (Ce(r) === "object" || typeof r == "function")) return r;
		if (r !== void 0) throw new TypeError("Derived constructors may only return object or undefined");
		return ki(e);
	}
	function ki(e) {
		if (e === void 0) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
		return e;
	}
	function Or(e) {
		var r = typeof Map == "function" ? /* @__PURE__ */ new Map() : void 0;
		return Or = function(n) {
			if (n === null || !Mi(n)) return n;
			if (typeof n != "function") throw new TypeError("Super expression must either be null or a function");
			if (typeof r < "u") {
				if (r.has(n)) return r.get(n);
				r.set(n, a);
			}
			function a() {
				return or(n, arguments, Be(this).constructor);
			}
			return a.prototype = Object.create(n.prototype, { constructor: {
				value: a,
				enumerable: !1,
				writable: !0,
				configurable: !0
			} }), $e(a, n);
		}, Or(e);
	}
	function or(e, r, t) {
		return Tt() ? or = Reflect.construct.bind() : or = function(a, l, s) {
			var p = [null];
			p.push.apply(p, l);
			var v = new (Function.bind.apply(a, p))();
			return s && $e(v, s.prototype), v;
		}, or.apply(null, arguments);
	}
	function Tt() {
		if (typeof Reflect > "u" || !Reflect.construct || Reflect.construct.sham) return !1;
		if (typeof Proxy == "function") return !0;
		try {
			return Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {})), !0;
		} catch {
			return !1;
		}
	}
	function Mi(e) {
		return Function.toString.call(e).indexOf("[native code]") !== -1;
	}
	function $e(e, r) {
		return $e = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(n, a) {
			return n.__proto__ = a, n;
		}, $e(e, r);
	}
	function Be(e) {
		return Be = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t) {
			return t.__proto__ || Object.getPrototypeOf(t);
		}, Be(e);
	}
	var ae = (function(e) {
		Pi(t, e);
		var r = Ci(t);
		function t(n) {
			var a;
			return Li(this, t), a = r.call(this, "invalid"), a.reason = n, a;
		}
		return Ii(t);
	})(Or(Error));
	function Ui(e) {
		if (typeof e == "string") {
			var r = e;
			if (e = Number(e), String(e) !== r) throw new ae("not_a_number");
		}
		if (typeof e != "number") throw new ae("not_a_number");
		if (isNaN(e)) throw new ae("invalid_number");
		if (!isFinite(e)) throw new ae("out_of_bounds");
		return e;
	}
	function ji(e) {
		if (typeof e == "string") return e;
		if (typeof e == "number") {
			if (isNaN(e)) throw new ae("invalid_number");
			if (!isFinite(e)) throw new ae("out_of_bounds");
			return String(e);
		}
		throw new ae("not_a_string");
	}
	function Vi(e) {
		if (typeof e == "boolean") return e;
		throw new ae("not_a_boolean");
	}
	function Fi(e, r) {
		var t = r.properties;
		if (e instanceof Date) {
			if (isNaN(e.valueOf())) throw new ae("out_of_bounds");
			return e;
		}
		if (typeof e == "number") {
			if (isNaN(e)) throw new ae("invalid_number");
			if (!isFinite(e)) throw new ae("out_of_bounds");
			var n = lt(e, t);
			if (isNaN(n.valueOf())) throw new ae("out_of_bounds");
			return n;
		}
		throw new ae("not_a_date");
	}
	var $i = [
		"isColumnOriented",
		"ignoreEmptyRows",
		"rowIndexSourceMap"
	];
	function qe(e) {
		"@babel/helpers - typeof";
		return qe = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(r) {
			return typeof r;
		} : function(r) {
			return r && typeof Symbol == "function" && r.constructor === Symbol && r !== Symbol.prototype ? "symbol" : typeof r;
		}, qe(e);
	}
	function Bi(e, r) {
		return Xi(e) || zi(e, r) || St(e, r) || Hi();
	}
	function Hi() {
		throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function zi(e, r) {
		var t = e == null ? null : typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t != null) {
			var n, a, l, s, p = [], v = !0, b = !1;
			try {
				if (l = (t = t.call(e)).next, r === 0) {
					if (Object(t) !== t) return;
					v = !1;
				} else for (; !(v = (n = l.call(t)).done) && (p.push(n.value), p.length !== r); v = !0);
			} catch (T) {
				b = !0, a = T;
			} finally {
				try {
					if (!v && t.return != null && (s = t.return(), Object(s) !== s)) return;
				} finally {
					if (b) throw a;
				}
			}
			return p;
		}
	}
	function Xi(e) {
		if (Array.isArray(e)) return e;
	}
	function Gi(e, r) {
		var t = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (t) return (t = t.call(e)).next.bind(t);
		if (Array.isArray(e) || (t = St(e)) || r && e && typeof e.length == "number") {
			t && (e = t);
			var n = 0;
			return function() {
				return n >= e.length ? { done: !0 } : {
					done: !1,
					value: e[n++]
				};
			};
		}
		throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
	}
	function St(e, r) {
		if (e) {
			if (typeof e == "string") return Nt(e, r);
			var t = Object.prototype.toString.call(e).slice(8, -1);
			if (t === "Object" && e.constructor && (t = e.constructor.name), t === "Map" || t === "Set") return Array.from(e);
			if (t === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)) return Nt(e, r);
		}
	}
	function Nt(e, r) {
		(r == null || r > e.length) && (r = e.length);
		for (var t = 0, n = new Array(r); t < r; t++) n[t] = e[t];
		return n;
	}
	function Zi(e, r) {
		if (e == null) return {};
		var t = Yi(e, r), n, a;
		if (Object.getOwnPropertySymbols) {
			var l = Object.getOwnPropertySymbols(e);
			for (a = 0; a < l.length; a++) n = l[a], !(r.indexOf(n) >= 0) && Object.prototype.propertyIsEnumerable.call(e, n) && (t[n] = e[n]);
		}
		return t;
	}
	function Yi(e, r) {
		if (e == null) return {};
		for (var t = {}, n = Object.keys(e), a, l = 0; l < n.length; l++) a = n[l], !(r.indexOf(a) >= 0) && (t[a] = e[a]);
		return t;
	}
	function Ot(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var n = Object.getOwnPropertySymbols(e);
			r && (n = n.filter(function(a) {
				return Object.getOwnPropertyDescriptor(e, a).enumerable;
			})), t.push.apply(t, n);
		}
		return t;
	}
	function At(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = arguments[r] != null ? arguments[r] : {};
			r % 2 ? Ot(Object(t), !0).forEach(function(n) {
				Wi(e, n, t[n]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : Ot(Object(t)).forEach(function(n) {
				Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(t, n));
			});
		}
		return e;
	}
	function Wi(e, r, t) {
		return r = Ki(r), r in e ? Object.defineProperty(e, r, {
			value: t,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = t, e;
	}
	function Ki(e) {
		var r = Qi(e, "string");
		return qe(r) === "symbol" ? r : String(r);
	}
	function Qi(e, r) {
		if (qe(e) !== "object" || e === null) return e;
		var t = e[Symbol.toPrimitive];
		if (t !== void 0) {
			var n = t.call(e, r || "default");
			if (qe(n) !== "object") return n;
			throw new TypeError("@@toPrimitive must return a primitive value.");
		}
		return (r === "string" ? String : Number)(e);
	}
	var Dt = {
		schemaPropertyValueForMissingColumn: void 0,
		schemaPropertyValueForMissingValue: null,
		schemaPropertyShouldSkipRequiredValidationForMissingColumn: function() {
			return !1;
		},
		getEmptyObjectValue: function() {
			return null;
		},
		getEmptyArrayValue: function() {
			return null;
		},
		isColumnOriented: !1,
		ignoreEmptyRows: !0,
		arrayValueSeparator: ","
	};
	function Ji(e, r, t) {
		t ? t = At(At({}, Dt), t) : t = Dt;
		var n = t, a = n.isColumnOriented, l = n.ignoreEmptyRows, s = n.rowIndexSourceMap, p = Zi(n, $i), v = s && s.slice();
		no(r), a && (e = to(e)), l && (e = e.filter(function(g, C) {
			return g.every(function(_) {
				return _ === null;
			}) ? (v && v.splice(C, 1), !1) : !0;
		}));
		for (var b = e[0], T = [], h = [], N = 1; N < e.length; N++) {
			var L = _t(r, e[N], N, void 0, b, h, p);
			T.push(L);
		}
		if (v) for (var j = Gi(h), H; !(H = j()).done;) {
			var M = H.value;
			M.row = v[M.row - 1] + 1;
		}
		return {
			rows: T,
			errors: h
		};
	}
	function _t(e, r, t, n, a, l, s) {
		for (var p = {}, v = !0, b = function(V) {
			var U = V.schemaEntry, $ = V.value, f = V.error, m = V.reason, w = {
				error: f,
				row: t + 1,
				column: U.column,
				value: $
			};
			return m && (w.reason = m), U.type && (w.type = U.type), w;
		}, T = [], h = function() {
			var V = L[N], U = e[V], $ = V, f = U.column, m = "".concat(n || "", ".").concat($), w, S = a.indexOf(f), A = S < 0;
			A || (w = r[S]);
			var I, q, k;
			if (U.schema) I = _t(U.schema, r, t, m, a, l, s);
			else if (A) "schemaPropertyValueForMissingColumn" in s && (I = s.schemaPropertyValueForMissingColumn);
			else if (w === void 0) "schemaPropertyValueForMissingValue" in s && (I = s.schemaPropertyValueForMissingValue);
			else if (w === null) "schemaPropertyValueForMissingValue" in s && (I = s.schemaPropertyValueForMissingValue);
			else if (Array.isArray(U.type)) {
				var E = ro(w, s.arrayValueSeparator).map(function(x) {
					if (!q) {
						var F = It(x, U, s);
						return F.error && (I = x, q = F.error, k = F.reason), F.value;
					}
				});
				q || (I = E.every(Ar) ? s.getEmptyArrayValue(E, { path: m }) : E);
			} else {
				var D = It(w, U, s);
				q = D.error, k = D.reason, I = q ? w : D.value;
			}
			!q && Ar(I) && U.required && T.push({
				schemaEntry: U,
				value: I,
				isMissingColumn: A
			}), q ? l.push(b({
				schemaEntry: U,
				value: I,
				error: q,
				reason: k
			})) : (v && !Ar(I) && (v = !1), I !== void 0 && (p[$] = I));
		}, N = 0, L = Object.keys(e); N < L.length; N++) h();
		if (v) return s.getEmptyObjectValue(p, { path: n });
		for (var j = 0, H = T; j < H.length; j++) {
			var M = H[j], g = M.schemaEntry, C = M.value;
			if (!(M.isMissingColumn && s.schemaPropertyShouldSkipRequiredValidationForMissingColumn(g.column, { object: p }))) {
				var _ = g.required;
				(typeof _ == "boolean" ? _ : _(p)) && l.push(b({
					schemaEntry: g,
					value: C,
					error: "required"
				}));
			}
		}
		return p;
	}
	function It(e, r, t) {
		if (e === null) return { value: null };
		var n;
		if (r.parse) throw new Error("`schemaEntry.parse` property was renamed to `schemaEntry.type`");
		if (r.type ? n = eo(e, Array.isArray(r.type) ? r.type[0] : r.type, t) : n = { value: e }, n.error) return n;
		if (n.value !== null) {
			if (r.oneOf && r.oneOf.indexOf(n.value) < 0) return {
				error: "invalid",
				reason: "unknown"
			};
			if (r.validate) try {
				r.validate(n.value);
			} catch (a) {
				return { error: a.message };
			}
		}
		return n;
	}
	function He(e, r) {
		try {
			var t = r(e);
			return t === void 0 ? { value: null } : { value: t };
		} catch (a) {
			var n = { error: a.message };
			return a.reason && (n.reason = a.reason), n;
		}
	}
	function eo(e, r, t) {
		switch (r) {
			case String: return He(e, ji);
			case Number: return He(e, Ui);
			case Date: return He(e, function(n) {
				return Fi(n, { properties: t.properties });
			});
			case Boolean: return He(e, Vi);
			default:
				if (typeof r == "function") return He(e, r);
				throw new Error("Unsupported schema type: ".concat(r && r.name || r));
		}
	}
	function xt(e, r, t) {
		for (var n = 0, a = ""; t + n < e.length;) {
			var l = e[t + n];
			if (l === r) return [a, n];
			if (l === "\"") {
				var s = xt(e, "\"", t + n + 1);
				a += s[0], n += 1 + s[1] + 1;
			} else a += l, n++;
		}
		return [a, n];
	}
	function ro(e, r) {
		for (var t = [], n = 0; n < e.length;) {
			var a = Bi(xt(e, r, n), 2), l = a[0], s = a[1];
			n += s + r.length, t.push(l.trim());
		}
		return t;
	}
	var to = function(r) {
		return r[0].map(function(t, n) {
			return r.map(function(a) {
				return a[n];
			});
		});
	};
	function no(e) {
		for (var r = 0, t = Object.keys(e); r < t.length; r++) {
			var n = t[r], a = e[n];
			if (qe(a.type) === "object" && !Array.isArray(a.type)) throw new Error("When defining a nested schema, use a `schema` property instead of a `type` property");
			if (!a.schema && !a.column) throw new Error("\"column\" not defined for schema entry \"".concat(n, "\"."));
		}
	}
	function Ar(e) {
		return e == null;
	}
	function ze(e) {
		"@babel/helpers - typeof";
		return ze = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(r) {
			return typeof r;
		} : function(r) {
			return r && typeof Symbol == "function" && r.constructor === Symbol && r !== Symbol.prototype ? "symbol" : typeof r;
		}, ze(e);
	}
	var io = ["schema"];
	function Rt(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var n = Object.getOwnPropertySymbols(e);
			r && (n = n.filter(function(a) {
				return Object.getOwnPropertyDescriptor(e, a).enumerable;
			})), t.push.apply(t, n);
		}
		return t;
	}
	function ar(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = arguments[r] != null ? arguments[r] : {};
			r % 2 ? Rt(Object(t), !0).forEach(function(n) {
				oo(e, n, t[n]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : Rt(Object(t)).forEach(function(n) {
				Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(t, n));
			});
		}
		return e;
	}
	function oo(e, r, t) {
		return r = ao(r), r in e ? Object.defineProperty(e, r, {
			value: t,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = t, e;
	}
	function ao(e) {
		var r = uo(e, "string");
		return ze(r) === "symbol" ? r : String(r);
	}
	function uo(e, r) {
		if (ze(e) !== "object" || e === null) return e;
		var t = e[Symbol.toPrimitive];
		if (t !== void 0) {
			var n = t.call(e, r || "default");
			if (ze(n) !== "object") return n;
			throw new TypeError("@@toPrimitive must return a primitive value.");
		}
		return (r === "string" ? String : Number)(e);
	}
	function so(e, r) {
		if (e == null) return {};
		var t = lo(e, r), n, a;
		if (Object.getOwnPropertySymbols) {
			var l = Object.getOwnPropertySymbols(e);
			for (a = 0; a < l.length; a++) n = l[a], !(r.indexOf(n) >= 0) && Object.prototype.propertyIsEnumerable.call(e, n) && (t[n] = e[n]);
		}
		return t;
	}
	function lo(e, r) {
		if (e == null) return {};
		for (var t = {}, n = Object.keys(e), a, l = 0; l < n.length; l++) a = n[l], !(r.indexOf(a) >= 0) && (t[a] = e[a]);
		return t;
	}
	function co(e, r, t) {
		var n = t.schema, a = so(t, io);
		if (a.map) throw new Error("`map` option was removed. Pass a `schema` option instead.");
		var l = Ai(e, r, ar(ar({}, a), {}, { properties: n || a.properties }));
		return n ? Ji(l.data, n, ar(ar({}, a), {}, { properties: l.properties })) : l;
	}
	function Dr(e) {
		var r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		return yn(e).then(function(t) {
			return co(t, Wt, r);
		});
	}
	function fo(e) {
		return Dr(e, { getSheets: !0 }).then(function(r) {
			return r.map(function(t) {
				return t.name;
			});
		});
	}
	const Lt = 1e3, po = 2e4, mo = 1e4;
	function Pt(e) {
		const r = [];
		let t = 0, n = e.length > Lt;
		for (const a of e.slice(0, Lt)) {
			if (t >= 2e4) {
				n = !0;
				break;
			}
			a.length > 100 && (n = !0);
			const l = a.slice(0, Math.min(100, po - t)).map((s) => {
				const p = s instanceof Date ? s.toISOString() : s == null ? "" : typeof s == "object" ? JSON.stringify(s) : String(s);
				return p.length > 1e4 ? (n = !0, `${p.slice(0, mo)}…`) : p;
			});
			t += l.length, r.push(l);
		}
		return {
			rows: r,
			truncated: n
		};
	}
	const ho = {
		maxEntries: 1e4,
		maxEntryUncompressedBytes: 67108864,
		maxTotalUncompressedBytes: 134217728
	}, vo = 101010256, go = 33639248, _r = 22, yo = 65535;
	function le(e) {
		return /* @__PURE__ */ new Error(`Office archive is not safe to preview: ${e}`);
	}
	function bo(e) {
		const r = e.byteLength - _r, t = Math.max(0, r - yo);
		for (let n = r; n >= t; n -= 1) if (e.getUint32(n, !0) === vo) return n;
		throw le("ZIP directory is missing");
	}
	function wo(e, r = ho) {
		if (e.byteLength < _r) throw le("file is truncated");
		const t = new DataView(e), n = bo(t), a = t.getUint16(n + 4, !0), l = t.getUint16(n + 6, !0), s = t.getUint16(n + 8, !0), p = t.getUint16(n + 10, !0), v = t.getUint32(n + 12, !0), b = t.getUint32(n + 16, !0), T = t.getUint16(n + 20, !0);
		if (n + _r + T > t.byteLength) throw le("ZIP comment is truncated");
		if (a !== 0 || l !== 0 || s !== p) throw le("multi-disk ZIP files are unsupported");
		if (p === 65535 || v === 4294967295 || b === 4294967295) throw le("ZIP64 files are unsupported");
		if (p > r.maxEntries) throw le("too many archive entries");
		if (b + v > n) throw le("ZIP directory is invalid");
		let h = b, N = 0;
		for (let L = 0; L < p; L += 1) {
			if (h + 46 > n || t.getUint32(h, !0) !== go) throw le("ZIP entry metadata is invalid");
			const j = t.getUint32(h + 24, !0);
			if (j === 4294967295) throw le("ZIP64 entries are unsupported");
			if (j > r.maxEntryUncompressedBytes) throw le("an archive entry is too large");
			if (N += j, N > r.maxTotalUncompressedBytes) throw le("expanded archive is too large");
			const H = t.getUint16(h + 28, !0), M = t.getUint16(h + 30, !0), g = t.getUint16(h + 32, !0);
			h += 46 + H + M + g;
		}
		if (h > b + v) throw le("ZIP directory size is invalid");
	}
	let Xe = null, Ir = [];
	self.onmessage = async (e) => {
		try {
			if (e.data.type === "open") {
				if (!e.data.data) throw new Error("Workbook data is missing");
				wo(e.data.data), Xe = new Blob([e.data.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), Ir = await fo(Xe);
				const t = Ir.slice(0, 50);
				if (!t.length) throw new Error("Workbook does not contain worksheets");
				const n = await Dr(Xe, { sheet: t[0] });
				self.postMessage({
					type: "loaded",
					sheetNames: t,
					activeSheet: t[0],
					...Pt(n)
				});
				return;
			}
			if (!Xe || !e.data.sheet || !Ir.includes(e.data.sheet)) throw new Error("Workbook is not loaded");
			const r = await Dr(Xe, { sheet: e.data.sheet });
			self.postMessage({
				type: "sheet",
				activeSheet: e.data.sheet,
				...Pt(r)
			});
		} catch (r) {
			self.postMessage({
				type: "error",
				error: r instanceof Error ? r.message : String(r)
			});
		}
	};
})();
