/* Senfluve Admin — home dashboard */
(function () {
  'use strict';
  const Admin = window.Admin;
  const { escapeHtml, fmtINR, fmtCompactINR, fmtNum, fmtShortDate, timeAgo, fmtDateTime, titleCase } = Admin.utils;
  const { icon, paymentBadge, fulfillmentBadge, pageHead, emptyState } = Admin;

  function trendHtml(change) {
    if (change === null || change === undefined) return '<span class="trend trend-flat">New</span> <span>no prior period data</span>';
    const rounded = Math.round(Number(change) * 10) / 10;
    if (rounded > 0) return `<span class="trend trend-up">▲ ${rounded}%</span> <span>vs previous period</span>`;
    if (rounded < 0) return `<span class="trend trend-down">▼ ${Math.abs(rounded)}%</span> <span>vs previous period</span>`;
    return '<span class="trend trend-flat">0%</span> <span>vs previous period</span>';
  }

  function niceMax(value) {
    if (!(value > 0)) return 100;
    const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
    const step = magnitude / 2;
    return Math.ceil(value / step) * step;
  }

  function buildChart(series) {
    const W = 760;
    const H = 250;
    const pad = { top: 16, right: 16, bottom: 30, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const n = series.length || 1;
    const maxValue = Math.max(...series.map((d) => d.sales), 0);
    const top = niceMax(maxValue);
    const xFor = (i) => (n <= 1 ? pad.left + plotW / 2 : pad.left + (i / (n - 1)) * plotW);
    const yFor = (v) => pad.top + (1 - v / top) * plotH;
    const bottomY = pad.top + plotH;

    const points = series.map((d, i) => ({ x: xFor(i), y: yFor(d.sales), ...d, index: i }));
    const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = points.length
      ? `${line} L${points[points.length - 1].x.toFixed(1)},${bottomY} L${points[0].x.toFixed(1)},${bottomY} Z`
      : '';

    let grid = '';
    const ticks = 4;
    for (let t = 0; t <= ticks; t += 1) {
      const value = (top / ticks) * t;
      const y = yFor(value);
      grid += `<line class="grid-line" x1="${pad.left}" x2="${W - pad.right}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"></line>`;
      grid += `<text class="axis-label" x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">${escapeHtml(fmtCompactINR(value))}</text>`;
    }

    let xLabels = '';
    const labelEvery = Math.max(1, Math.ceil(n / 6));
    series.forEach((d, i) => {
      if (i % labelEvery === 0 || i === n - 1) {
        if (i === n - 1 && i % labelEvery !== 0 && i - Math.floor((n - 1) / labelEvery) * labelEvery < labelEvery / 2) return;
        xLabels += `<text class="axis-label" x="${xFor(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${escapeHtml(d.label)}</text>`;
      }
    });

    const maxPoint = points.reduce((best, p) => (p.sales > (best ? best.sales : -1) ? p : best), null);
    const circlePoints = points
      .map((p) => `<circle class="point" data-chart-point="${p.index}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="0" fill="none" stroke="none"></circle>`)
      .join('');
    const hitWidth = Math.max(6, plotW / n);
    const hits = points
      .map((p) => `<rect class="chart-hit" data-chart-hit="${p.index}" x="${(p.x - hitWidth / 2).toFixed(1)}" y="${pad.top}" width="${hitWidth.toFixed(1)}" height="${plotH}" fill="transparent"></rect>`)
      .join('');
    const activeCircle = maxPoint
      ? `<circle class="point is-active" data-chart-active cx="${maxPoint.x.toFixed(1)}" cy="${maxPoint.y.toFixed(1)}" r="4"></circle>`
      : '';
    const hoverLine = `<line class="hover-line" data-chart-line x1="0" x2="0" y1="${pad.top}" y2="${bottomY}" style="display:none"></line>`;

    const ariaLabel = maxPoint && maxPoint.sales > 0
      ? `Sales chart for the last ${n} days. Highest day: ${maxPoint.label} with ${fmtINR(maxPoint.sales)}.`
      : `Sales chart for the last ${n} days. No sales recorded in this period.`;

    return { W, H, points, svg: `
      <div class="chart-wrap" data-chart-wrap tabindex="0" role="img" aria-label="${escapeHtml(ariaLabel)}">
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#c9a96e" stop-opacity="0.34"></stop>
              <stop offset="100%" stop-color="#c9a96e" stop-opacity="0.02"></stop>
            </linearGradient>
          </defs>
          ${grid}${xLabels}
          <path class="area" d="${area}"></path>
          <path class="line" d="${line}"></path>
          ${hoverLine}${circlePoints}${activeCircle}${hits}
        </svg>
        <div class="chart-tooltip" data-chart-tooltip hidden></div>
      </div>` };
  }

  function wireChart(main) {
    const wrap = main.querySelector('[data-chart-wrap]');
    if (!wrap) return;
    const svg = wrap.querySelector('svg');
    const tooltip = wrap.querySelector('[data-chart-tooltip]');
    const line = wrap.querySelector('[data-chart-line]');
    const active = wrap.querySelector('[data-chart-active]');
    const points = JSON.parse(wrap.dataset.points || '[]');
    if (!points.length) return;
    let activeIndex = points.reduce((best, p) => (p.sales > points[best].sales ? p.index : best), 0);

    function show(index) {
      const p = points[index];
      if (!p) return;
      if (active) {
        active.setAttribute('cx', p.x.toFixed(1));
        active.setAttribute('cy', p.y.toFixed(1));
        active.setAttribute('r', '5');
      }
      if (line) {
        line.setAttribute('x1', p.x.toFixed(1));
        line.setAttribute('x2', p.x.toFixed(1));
        line.style.display = '';
      }
      tooltip.hidden = false;
      tooltip.innerHTML = `<strong>${escapeHtml(fmtShortDate(p.date))}</strong><span>${fmtINR(p.sales)} · ${p.orders} ${p.orders === 1 ? 'order' : 'orders'}</span>`;
      const svgRect = svg.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      const left = svgRect.left - wrapRect.left + (p.x / 760) * svgRect.width;
      const top = svgRect.top - wrapRect.top + (p.y / 250) * svgRect.height;
      tooltip.style.left = Math.max(56, Math.min(wrapRect.width - 56, left)) + 'px';
      tooltip.style.top = Math.max(44, top) + 'px';
    }
    function hide() {
      tooltip.hidden = true;
      if (line) line.style.display = 'none';
      if (active && points[activeIndex]) {
        active.setAttribute('cx', points[activeIndex].x.toFixed(1));
        active.setAttribute('cy', points[activeIndex].y.toFixed(1));
        active.setAttribute('r', '4');
      }
    }
    svg.addEventListener('pointermove', (event) => {
      const hit = event.target.closest('[data-chart-hit]');
      if (hit) show(Number(hit.dataset.chartHit));
    });
    svg.addEventListener('pointerleave', hide);
    wrap.addEventListener('focus', () => show(activeIndex));
    wrap.addEventListener('blur', hide);
    wrap.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        activeIndex = Math.max(0, Math.min(points.length - 1, activeIndex + (event.key === 'ArrowRight' ? 1 : -1)));
        show(activeIndex);
      }
    });
  }

  function dashboardHtml(data, range) {
    const m = data.metrics;
    const totalPayments = (data.payment_counts.paid || 0) + (data.payment_counts.pending || 0) + (data.payment_counts.refunded || 0);
    const totalSales = data.series.reduce((sum, d) => sum + d.sales, 0);
    const totalOrders = data.series.reduce((sum, d) => sum + d.orders, 0);
    const bestDay = data.series.reduce((best, d) => (d.sales > (best ? best.sales : -1) ? d : best), null);
    const chart = buildChart(data.series);
    const unfulfilled = data.fulfillment_counts.unfulfilled || 0;
    const paidUnfulfilled = data.recent_orders.filter((o) => o.fulfillment_status === 'unfulfilled' && o.payment_status === 'paid').length;

    const paymentRows = ['paid', 'pending', 'refunded'].map((key) => {
      const count = data.payment_counts[key] || 0;
      const pct = totalPayments ? Math.round((count / totalPayments) * 100) : 0;
      const label = key === 'pending' ? 'Unpaid' : titleCase(key);
      return `<div class="breakdown-row"><span class="breakdown-label">${label}</span><div class="breakdown-track" role="presentation"><div class="breakdown-fill is-${key}" style="width:${count ? Math.max(pct, 3) : 0}%"></div></div><span class="breakdown-count">${count}</span></div>`;
    }).join('');

    const recentRows = data.recent_orders.length
      ? data.recent_orders.map((o) => `
          <tr class="is-clickable" data-href="#/orders/${o.id}">
            <td><a class="link" href="#/orders/${o.id}">${escapeHtml(o.order_number)}</a><span class="cell-sub">${escapeHtml(timeAgo(o.created_at))}</span></td>
            <td><span class="cell-main">${escapeHtml(o.first_name + ' ' + o.last_name)}</span><span class="cell-sub">${escapeHtml(o.city || '—')}</span></td>
            <td>${paymentBadge(o.payment_status)}</td>
            <td>${fulfillmentBadge(o.fulfillment_status)}</td>
            <td class="num"><strong>${fmtINR(o.total)}</strong></td>
          </tr>`).join('')
      : `<tr><td colspan="5">${emptyState({ iconName: 'orders', title: 'No orders yet', text: 'Orders placed on the storefront will appear here.' })}</td></tr>`;

    const lowStockRows = data.low_stock.length
      ? data.low_stock.map((v) => {
          const out = v.stock <= 0;
          return `<a class="list-row is-link" href="#/products?edit=${v.product_id}">
            <img class="mini-thumb" src="/media/bottle/${encodeURIComponent(v.slug)}.svg?view=1" alt="" width="34" height="42" loading="lazy">
            <span class="row-main"><strong>${escapeHtml(v.name)}</strong><small>${escapeHtml(v.label)} · ${fmtINR(v.price)}</small></span>
            <span class="badge ${out ? 'badge-danger' : 'badge-warning'}">${out ? 'Sold out' : v.stock + ' left'}</span>
          </a>`;
        }).join('')
      : `<div class="list-row"><span class="row-main"><strong>Stock looks healthy</strong><small>No active variants are at or below 8 units.</small></span><span class="badge badge-success">All good</span></div>`;

    const topRows = data.top_products.length
      ? data.top_products.map((p, i) => `
          <div class="list-row">
            <span class="rank">${i + 1}</span>
            <img class="mini-thumb" src="${escapeHtml(p.image || `/media/bottle/${p.slug}.svg?view=1`)}" alt="" width="34" height="42" loading="lazy">
            <span class="row-main"><strong>${escapeHtml(p.name)}</strong><small>${fmtNum(p.units)} ${p.units === 1 ? 'unit' : 'units'} sold</small></span>
            <span class="row-side"><strong>${fmtINR(p.revenue)}</strong></span>
          </div>`).join('')
      : emptyState({ iconName: 'products', title: 'No product sales in this period', text: 'Top sellers will show up once orders come in.' });

    const rangeLabel = range === 7 ? '7 days' : range === 90 ? '90 days' : '30 days';
    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const firstName = (Admin.state.user.name || 'there').split(' ')[0];

    return `
      <div class="index-banner" role="note">${icon('info', 17)}<div><strong>Demo workspace.</strong> Every order, review and payment status here is sample data for the Senfluve demo store. No real payments are processed or refunded.</div></div>
      ${pageHead({
        title: `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${firstName}`,
        subtitle: `${escapeHtml(today)} · Here’s what’s happening at Senfluve.`,
        actions: `<div class="range-tabs" role="group" aria-label="Reporting period">
            <a class="range-tab ${range === 7 ? 'is-active' : ''}" href="#/dashboard?range=7" ${range === 7 ? 'aria-current="true"' : ''}>7 days</a>
            <a class="range-tab ${range === 30 ? 'is-active' : ''}" href="#/dashboard?range=30" ${range === 30 ? 'aria-current="true"' : ''}>30 days</a>
            <a class="range-tab ${range === 90 ? 'is-active' : ''}" href="#/dashboard?range=90" ${range === 90 ? 'aria-current="true"' : ''}>90 days</a>
          </div>`,
      })}

      <div class="metric-grid">
        <article class="metric-card">
          <div class="metric-label">${icon('card', 15)} Total sales</div>
          <div class="metric-value">${fmtINR(m.sales)}</div>
          <div class="metric-foot">${trendHtml(m.sales_change)}</div>
        </article>
        <article class="metric-card">
          <div class="metric-label">${icon('orders', 15)} Orders</div>
          <div class="metric-value">${fmtNum(m.orders)}</div>
          <div class="metric-foot">${trendHtml(m.orders_change)}</div>
        </article>
        <article class="metric-card">
          <div class="metric-label">${icon('tag', 15)} Average order value</div>
          <div class="metric-value">${fmtINR(m.aov)}</div>
          <div class="metric-foot">${trendHtml(m.aov_change)}</div>
        </article>
        <article class="metric-card">
          <div class="metric-label">${icon('customers', 15)} Returning customer rate</div>
          <div class="metric-value">${Number(m.returning_rate || 0).toFixed(1)}%</div>
          <div class="metric-foot"><span><strong>${fmtNum(m.repeat_customers)}</strong> repeat · <strong>${fmtNum(m.new_customers)}</strong> new</span></div>
        </article>
      </div>

      <div class="dash-grid">
        <div class="dash-col">
          <section class="card" aria-labelledby="sales-chart-title">
            <div class="card-head">
              <div><h2 class="card-title" id="sales-chart-title">Total sales</h2><p class="card-sub">Sales from valid demo orders over the last ${rangeLabel} · ${escapeHtml(data.store ? 'prices in INR' : 'INR')}</p></div>
              <span class="badge badge-gold badge-plain">${escapeHtml(rangeLabel)}</span>
            </div>
            <div class="card-body" style="padding-bottom:6px">
              ${chart.svg}
              <div class="chart-summary">
                <span><strong>${fmtINR(totalSales)}</strong> in valid sales</span>
                <span><strong>${fmtNum(totalOrders)}</strong> valid ${totalOrders === 1 ? 'order' : 'orders'}</span>
                ${bestDay && bestDay.sales > 0 ? `<span>Best day: <strong>${escapeHtml(fmtShortDate(bestDay.date))}</strong> (${fmtINR(bestDay.sales)})</span>` : ''}
              </div>
            </div>
          </section>

          <section class="card" aria-labelledby="recent-orders-title">
            <div class="card-head">
              <div><h2 class="card-title" id="recent-orders-title">Recent orders</h2><p class="card-sub">The latest activity from the storefront.</p></div>
              <a class="btn btn-secondary btn-sm" href="#/orders">View all</a>
            </div>
            <div class="card-body card-body-flush" style="margin-top:12px">
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Fulfillment</th><th class="num">Total</th></tr></thead>
                  <tbody>${recentRows}</tbody>
                </table>
              </div>
            </div>
          </section>

          <section class="card" aria-labelledby="top-products-title">
            <div class="card-head">
              <div><h2 class="card-title" id="top-products-title">Top products by revenue</h2><p class="card-sub">Best performers in the last ${rangeLabel}.</p></div>
              <a class="btn btn-secondary btn-sm" href="#/products">All products</a>
            </div>
            <div class="list-rows" style="margin-top:10px">${topRows}</div>
          </section>
        </div>

        <div class="dash-col">
          <section class="card" aria-labelledby="fulfil-title">
            <div class="card-head">
              <div><h2 class="card-title" id="fulfil-title">Orders to fulfill</h2><p class="card-sub">Unfulfilled orders across the last ${rangeLabel}</p></div>
            </div>
            <div class="card-body">
              <div class="fulfil-summary">
                <span class="fulfil-big">${fmtNum(unfulfilled)}</span>
                <span class="fulfil-copy">${unfulfilled ? 'waiting to be packed and dispatched' : 'nothing waiting right now'}</span>
              </div>
              ${unfulfilled ? `<div class="alert-banner" style="margin-top:14px;padding:10px 12px"><span class="alert-banner-icon">${icon('package', 16)}</span><div class="alert-banner-copy"><strong>Pack, add tracking, then mark fulfilled.</strong><span>Open an order to record its tracking number and update its status.</span></div></div>` : ''}
              <div style="margin-top:14px"><a class="btn ${unfulfilled ? 'btn-primary' : 'btn-secondary'} btn-block" href="#/orders?status=unfulfilled">${icon('orders', 15)} ${unfulfilled ? 'Fulfil orders' : 'View all orders'}</a></div>
            </div>
          </section>

          <section class="card" aria-labelledby="payments-title">
            <div class="card-head">
              <div><h2 class="card-title" id="payments-title">Payments</h2><p class="card-sub">Payment status of orders in this period</p></div>
            </div>
            <div class="card-body">
              <div class="breakdown">${paymentRows}</div>
              <p class="card-sub" style="margin-top:12px">COD orders stay unpaid until payment is collected. UPI is confirmed manually in this demo.</p>
            </div>
          </section>

          <section class="card" aria-labelledby="inventory-title">
            <div class="card-head">
              <div><h2 class="card-title" id="inventory-title">Low stock</h2><p class="card-sub">Active variants with 8 units or fewer</p></div>
              <a class="btn btn-secondary btn-sm" href="#/products">Manage</a>
            </div>
            <div class="list-rows" style="margin-top:10px">${lowStockRows}</div>
          </section>
        </div>
      </div>`;
  }

  Admin.routes.dashboard = async function dashboard(main, route, token) {
    const range = [7, 30, 90].includes(Number(route.query.range)) ? Number(route.query.range) : 30;
    const data = await Admin.api('/overview?range=' + range);
    if (!Admin.isCurrent(token)) return;
    Admin.state.overview = data;
    Admin.updateNavBadge('orders', data.fulfillment_counts.unfulfilled || 0, true);
    const tmp = document.createElement('div');
    tmp.innerHTML = dashboardHtml(data, range);
    const wrap = tmp.querySelector('[data-chart-wrap]');
    const chart = buildChart(data.series);
    if (wrap) wrap.dataset.points = JSON.stringify(chart.points);
    main.innerHTML = tmp.innerHTML;
    const insertedWrap = main.querySelector('[data-chart-wrap]');
    if (insertedWrap) insertedWrap.dataset.points = JSON.stringify(chart.points);
    wireChart(main);
    main.querySelectorAll('tr[data-href]').forEach((row) => {
      row.addEventListener('click', (event) => {
        if (event.target.closest('a, button')) return;
        Admin.go(row.dataset.href);
      });
    });
  };
})();
