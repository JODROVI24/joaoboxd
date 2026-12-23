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

    function initBillingToggle(doc) {
        var buttons = doc.querySelectorAll('[data-billing]');
        var priceNodes = doc.querySelectorAll('[data-plan-price]');
        var statusNode = doc.getElementById('billing-status');
        if (!buttons.length || !priceNodes.length) {
            return;
        }

        function applyCycle(cycle) {
            buttons.forEach(function (btn) {
                var active = btn.getAttribute('data-billing') === cycle;
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            priceNodes.forEach(function (node) {
                var text = getPlanPriceText(node.dataset, cycle);
                if (text) {
                    node.textContent = text;
                }
            });
            if (statusNode) {
                statusNode.textContent =
                    cycle === 'monthly'
                        ? 'Preços exibidos na cobrança mensal.'
                        : 'Preços exibidos na cobrança anual.';
            }
        }

        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var cycle = btn.getAttribute('data-billing') || 'annual';
                applyCycle(cycle);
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

    function initNewsFilter(doc) {
        var input = doc.getElementById('news-filter');
        if (!input) {
            return;
        }
        var cards = Array.prototype.slice.call(doc.querySelectorAll('#conteudo .container'));
        var countNode = doc.getElementById('news-filter-count');
        var emptyNode = doc.getElementById('news-empty-state');
        var clearBtn = doc.getElementById('news-filter-clear');

        function applyFilter() {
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
        }

        input.addEventListener('input', applyFilter);
        input.addEventListener('keydown', function (event) {
            if (event && event.key === 'Escape' && input.value) {
                input.value = '';
                applyFilter();
            }
        });
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                input.value = '';
                applyFilter();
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
