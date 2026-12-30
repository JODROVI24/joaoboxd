(function (root) {
    'use strict';

    /**
     * Normalizes text for accent- and case-insensitive search matching.
     * @param {string} value
     * @returns {string}
     */
    function normalizeSearchText(value) {
        return String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    /**
     * Filters an array of news records ({ text }) by search query.
     * @param {Array<{text: string}>} records
     * @param {string} query
     * @returns {Array<boolean>} Visibility flags matching input order
     */
    function filterNewsRecords(records, query) {
        var needle = normalizeSearchText(query);
        return (records || []).map(function (rec) {
            if (!needle) {
                return true;
            }
            var haystack = normalizeSearchText(rec && rec.text);
            return haystack.indexOf(needle) !== -1;
        });
    }

    /**
     * Resolves price text for a plan card dataset given a billing cycle.
     * @param {{priceAnnual?: string, priceMonthly?: string}} dataset
     * @param {string} cycle - 'annual' or 'monthly'
     * @returns {string}
     */
    function getPlanPriceText(dataset, cycle) {
        if (!dataset) {
            return '';
        }
        if (cycle === 'monthly' && dataset.priceMonthly) {
            return dataset.priceMonthly;
        }
        return dataset.priceAnnual || '';
    }

    var BILLING_STORAGE_KEY = 'joaoboxd:billingCycle';

    function readSavedBillingCycle() {
        try {
            if (typeof root.localStorage === 'undefined') {
                return null;
            }
            var saved = root.localStorage.getItem(BILLING_STORAGE_KEY);
            return saved === 'annual' || saved === 'monthly' ? saved : null;
        } catch (err) {
            return null;
        }
    }

    function saveBillingCycle(cycle) {
        try {
            if (typeof root.localStorage !== 'undefined') {
                root.localStorage.setItem(BILLING_STORAGE_KEY, cycle);
            }
        } catch (err) {
            // Storage may be blocked in private/sandboxed browsing contexts
        }
    }

    function initBillingToggle(doc) {
        var buttons = doc.querySelectorAll('[data-billing]');
        var priceNodes = doc.querySelectorAll('[data-plan-price]');
        var statusNode = doc.getElementById('billing-status');
        if (!buttons.length || !priceNodes.length) {
            return;
        }

        function applyCycle(cycle, persist) {
            var normalized = cycle === 'monthly' ? 'monthly' : 'annual';
            buttons.forEach(function (btn) {
                var active = btn.getAttribute('data-billing') === normalized;
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            priceNodes.forEach(function (node) {
                var text = getPlanPriceText(node.dataset, normalized);
                if (text) {
                    node.textContent = text;
                }
            });
            if (statusNode) {
                statusNode.textContent =
                    normalized === 'monthly'
                        ? 'Preços exibidos na cobrança mensal.'
                        : 'Preços exibidos na cobrança anual.';
            }
            if (persist) {
                saveBillingCycle(normalized);
            }
        }

        var initialCycle = readSavedBillingCycle();
        if (initialCycle) {
            applyCycle(initialCycle, false);
        }

        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var cycle = btn.getAttribute('data-billing') || 'annual';
                applyCycle(cycle, true);
            });
        });
    }

    function initMobileNav(doc) {
        var toggle = doc.querySelector('.nav-toggle');
        var menu = doc.getElementById('nav-menu');
        if (doc.documentElement && doc.documentElement.classList) {
            doc.documentElement.classList.add('js-ready');
        }
        if (!toggle || !menu) {
            return;
        }

        function setOpen(open) {
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (menu.classList) {
                menu.classList.toggle('is-open', open);
            }
        }

        toggle.addEventListener('click', function () {
            var isOpen = toggle.getAttribute('aria-expanded') === 'true';
            setOpen(!isOpen);
        });

        menu.addEventListener('click', function (event) {
            var target = event && event.target;
            if (target && target.tagName === 'A' && toggle.getAttribute('aria-expanded') === 'true') {
                setOpen(false);
            }
        });

        doc.addEventListener('click', function (event) {
            if (toggle.getAttribute('aria-expanded') !== 'true') {
                return;
            }
            var target = event && event.target;
            if (!target) {
                return;
            }
            var insideMenu = typeof menu.contains === 'function' && menu.contains(target);
            var insideToggle = typeof toggle.contains === 'function' && toggle.contains(target);
            if (!insideMenu && !insideToggle) {
                setOpen(false);
            }
        });

        doc.addEventListener('keydown', function (event) {
            if (event && event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
                setOpen(false);
                if (typeof toggle.focus === 'function') {
                    toggle.focus();
                }
            }
        });
    }

    function readInitialSearchParam() {
        try {
            if (!root.location || typeof root.location.search !== 'string') {
                return '';
            }
            var params = new URLSearchParams(root.location.search);
            return params.get('q') || '';
        } catch (err) {
            return '';
        }
    }

    function syncSearchQueryParam(query) {
        try {
            if (!root.history || typeof root.history.replaceState !== 'function' || !root.location) {
                return;
            }
            var params = new URLSearchParams(root.location.search || '');
            var trimmed = String(query || '').trim();
            if (trimmed) {
                params.set('q', trimmed);
            } else {
                params.delete('q');
            }
            var qs = params.toString();
            var nextUrl =
                (root.location.pathname || '') +
                (qs ? '?' + qs : '') +
                (root.location.hash || '');
            root.history.replaceState(null, '', nextUrl);
        } catch (err) {
            // Ignore history API restrictions (e.g., file:// origins)
        }
    }

    function initNewsFilter(doc) {
        var input = doc.getElementById('news-filter');
        if (!input) {
            return;
        }
        var cards = Array.prototype.slice.call(doc.querySelectorAll('#conteudo .container'));
        var countNode = doc.getElementById('news-filter-count');
        var emptyNode = doc.getElementById('news-empty-state');
        var clearBtn = doc.getElementById('news-filter-clear');

        function applyFilter(syncUrl) {
            var records = cards.map(function (card) {
                return { text: card.textContent || '' };
            });
            var visibility = filterNewsRecords(records, input.value);
            var visibleCount = 0;

            cards.forEach(function (card, idx) {
                var show = Boolean(visibility[idx]);
                card.hidden = !show;
                if (show) {
                    visibleCount += 1;
                }
            });

            if (clearBtn) {
                clearBtn.hidden = !String(input.value || '').trim();
            }
            if (countNode) {
                countNode.textContent =
                    visibleCount === 1
                        ? '1 artigo exibido'
                        : visibleCount + ' artigos exibidos';
            }
            if (emptyNode) {
                emptyNode.hidden = visibleCount > 0;
            }
            if (syncUrl) {
                syncSearchQueryParam(input.value);
            }
        }

        var initialQuery = readInitialSearchParam();
        if (initialQuery) {
            input.value = initialQuery;
            applyFilter(false);
        }

        input.addEventListener('input', function () {
            applyFilter(true);
        });
        input.addEventListener('keydown', function (event) {
            if (event && event.key === 'Escape' && input.value) {
                input.value = '';
                applyFilter(true);
            }
        });
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                input.value = '';
                applyFilter(true);
                if (typeof input.focus === 'function') {
                    input.focus();
                }
            });
        }
    }

    function initAll() {
        if (typeof document === 'undefined') {
            return;
        }
        initMobileNav(document);
        initBillingToggle(document);
        initNewsFilter(document);
    }

    var api = {
        normalizeSearchText: normalizeSearchText,
        filterNewsRecords: filterNewsRecords,
        getPlanPriceText: getPlanPriceText,
        initMobileNav: initMobileNav,
        initBillingToggle: initBillingToggle,
        initNewsFilter: initNewsFilter,
        initAll: initAll,
    };

    root.JoaoboxdUI = api;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initAll);
        } else {
            initAll();
        }
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
