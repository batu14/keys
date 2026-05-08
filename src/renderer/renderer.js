const api = window.serverKeys;

const state = {
  customers: [],
  selectedCustomerId: null,
  servers: [],
  searchQuery: '',
  expandedServers: new Set(),
  passwordVisible: new Set()
};

const els = {
  customerList: document.getElementById('customerList'),
  customerSearch: document.getElementById('customerSearch'),
  customerCount: document.getElementById('customerCount'),
  addCustomerBtn: document.getElementById('addCustomerBtn'),
  emptyAddCustomer: document.getElementById('emptyAddCustomer'),
  emptyMain: document.getElementById('emptyMain'),
  customerView: document.getElementById('customerView'),
  customerName: document.getElementById('customerName'),
  customerMeta: document.getElementById('customerMeta'),
  customerAvatar: document.getElementById('customerAvatar'),
  customerInfoGrid: document.getElementById('customerInfoGrid'),
  serverList: document.getElementById('serverList'),
  serverCountText: document.getElementById('serverCountText'),
  addServerBtn: document.getElementById('addServerBtn'),
  editCustomerBtn: document.getElementById('editCustomerBtn'),
  deleteCustomerBtn: document.getElementById('deleteCustomerBtn'),
  modal: {
    backdrop: document.getElementById('modalBackdrop'),
    title: document.getElementById('modalTitle'),
    body: document.getElementById('modalBody'),
    save: document.getElementById('modalSave'),
    cancel: document.getElementById('modalCancel'),
    close: document.getElementById('modalClose')
  },
  toast: document.getElementById('toast')
};

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function showToast(message, type = 'success') {
  els.toast.textContent = message;
  els.toast.className = `toast ${type}`;
  els.toast.classList.remove('hidden');
  setTimeout(() => els.toast.classList.add('hidden'), 2200);
}

async function loadCustomers() {
  state.customers = state.searchQuery
    ? await api.customers.search(state.searchQuery)
    : await api.customers.list();
  renderCustomerList();
}

function renderCustomerList() {
  els.customerCount.textContent = `${state.customers.length} müşteri`;

  if (state.customers.length === 0) {
    els.customerList.innerHTML = `<div class="empty-state-small">${state.searchQuery ? 'Sonuç bulunamadı' : 'Henüz müşteri eklenmemiş'}</div>`;
    return;
  }

  els.customerList.innerHTML = state.customers
    .map((c) => `
      <div class="customer-item ${c.id === state.selectedCustomerId ? 'active' : ''}" data-id="${c.id}">
        <div class="customer-avatar-small">${escapeHtml(getInitials(c.name))}</div>
        <div class="customer-item-text">
          <div class="customer-item-name">${escapeHtml(c.name)}</div>
          ${c.company ? `<div class="customer-item-company">${escapeHtml(c.company)}</div>` : ''}
        </div>
        <span class="server-badge">${c.server_count}</span>
      </div>
    `)
    .join('');

  els.customerList.querySelectorAll('.customer-item').forEach((el) => {
    el.addEventListener('click', () => selectCustomer(Number(el.dataset.id)));
  });
}

async function selectCustomer(id) {
  state.selectedCustomerId = id;
  state.expandedServers.clear();
  state.passwordVisible.clear();
  renderCustomerList();
  await loadCustomerView();
}

async function loadCustomerView() {
  if (!state.selectedCustomerId) {
    els.emptyMain.classList.remove('hidden');
    els.customerView.classList.add('hidden');
    return;
  }

  const customer = await api.customers.get(state.selectedCustomerId);
  if (!customer) {
    state.selectedCustomerId = null;
    return loadCustomerView();
  }

  state.servers = await api.servers.listByCustomer(state.selectedCustomerId);

  els.emptyMain.classList.add('hidden');
  els.customerView.classList.remove('hidden');

  els.customerName.textContent = customer.name;
  els.customerAvatar.textContent = getInitials(customer.name);
  els.customerMeta.textContent = customer.company || 'Şirket bilgisi yok';

  els.customerInfoGrid.innerHTML = `
    ${infoCard('Şirket', customer.company)}
    ${infoCard('E-posta', customer.email)}
    ${infoCard('Telefon', customer.phone)}
    ${infoCard('Eklenme', formatDate(customer.created_at))}
    ${customer.notes ? `<div class="info-card" style="grid-column: 1 / -1;">
      <div class="info-card-label">Notlar</div>
      <div class="info-card-value">${escapeHtml(customer.notes)}</div>
    </div>` : ''}
  `;

  els.serverCountText.textContent = `${state.servers.length} sunucu`;
  renderServers();
}

function infoCard(label, value) {
  const isEmpty = !value || value === '';
  return `
    <div class="info-card">
      <div class="info-card-label">${escapeHtml(label)}</div>
      <div class="info-card-value ${isEmpty ? 'empty' : ''}">${isEmpty ? '—' : escapeHtml(value)}</div>
    </div>
  `;
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

function renderServers() {
  if (state.servers.length === 0) {
    els.serverList.innerHTML = `
      <div class="no-servers">
        <p>Bu müşteri için henüz sunucu eklenmemiş.</p>
        <p style="margin-top: 6px; font-size: 12px;">Sağ üstteki "Sunucu Ekle" butonunu kullanabilirsiniz.</p>
      </div>
    `;
    return;
  }

  els.serverList.innerHTML = state.servers.map((s) => renderServerCard(s)).join('');

  els.serverList.querySelectorAll('[data-toggle]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.server-card-actions') || e.target.closest('.copy-btn') || e.target.closest('.password-field')) {
        return;
      }
      const id = Number(el.dataset.toggle);
      if (state.expandedServers.has(id)) {
        state.expandedServers.delete(id);
      } else {
        state.expandedServers.add(id);
      }
      renderServers();
    });
  });

  els.serverList.querySelectorAll('[data-edit-server]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      openServerModal(Number(el.dataset.editServer));
    });
  });

  els.serverList.querySelectorAll('[data-delete-server]').forEach((el) => {
    el.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = Number(el.dataset.deleteServer);
      const server = state.servers.find((s) => s.id === id);
      const ok = await api.dialog.confirm({
        title: 'Sunucuyu Sil',
        message: `"${server.name}" silinecek`,
        detail: 'Bu işlem geri alınamaz.',
        confirmLabel: 'Sil'
      });
      if (ok) {
        await api.servers.delete(id);
        await loadCustomerView();
        await loadCustomers();
        showToast('Sunucu silindi');
      }
    });
  });

  els.serverList.querySelectorAll('[data-copy]').forEach((el) => {
    el.addEventListener('click', async (e) => {
      e.stopPropagation();
      await api.clipboard.write(el.dataset.copy);
      showToast('Panoya kopyalandı');
    });
  });

  els.serverList.querySelectorAll('[data-toggle-password]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = Number(el.dataset.togglePassword);
      if (state.passwordVisible.has(id)) {
        state.passwordVisible.delete(id);
      } else {
        state.passwordVisible.add(id);
      }
      renderServers();
    });
  });
}

function renderServerCard(s) {
  const expanded = state.expandedServers.has(s.id);
  const showPassword = state.passwordVisible.has(s.id);
  const ipPort = [s.ip_address, s.port].filter(Boolean).join(':');

  return `
    <div class="server-card ${expanded ? 'expanded' : ''}">
      <div class="server-card-header" data-toggle="${s.id}">
        <div class="server-card-title">
          <div class="server-icon">${serverIcon(s.type)}</div>
          <div style="min-width: 0; flex: 1;">
            <div class="server-name-row">
              <span class="server-name">${escapeHtml(s.name)}</span>
              ${s.type ? `<span class="server-type-tag">${escapeHtml(s.type)}</span>` : ''}
            </div>
            ${ipPort ? `<div class="server-meta">${escapeHtml(ipPort)}${s.username ? ' · ' + escapeHtml(s.username) : ''}</div>` : ''}
          </div>
        </div>
        <div class="server-card-actions">
          <button class="icon-btn" data-edit-server="${s.id}" title="Düzenle">✎</button>
          <button class="icon-btn danger" data-delete-server="${s.id}" title="Sil">🗑</button>
          <span class="icon-btn chevron">▾</span>
        </div>
      </div>
      <div class="server-card-body">
        <div class="detail-grid">
          ${detailItem('IP Adresi', s.ip_address, true)}
          ${detailItem('Port', s.port, true)}
          ${detailItem('Kullanıcı Adı', s.username, true)}
          ${passwordDetail(s, showPassword)}
          ${detailItem('İşletim Sistemi', s.os)}
          ${detailItem('Sağlayıcı', s.provider)}
          ${detailItem('Konum', s.location)}
        </div>
        ${s.ssh_key ? `
          <div class="form-group full" style="margin-top: 16px;">
            <div class="detail-label">SSH Anahtarı</div>
            <div class="notes-block" style="font-family: ui-monospace, monospace; font-size: 11px; max-height: 120px; overflow-y: auto;">${escapeHtml(s.ssh_key)}</div>
          </div>
        ` : ''}
        ${s.notes ? `
          <div class="form-group full" style="margin-top: 12px;">
            <div class="detail-label">Notlar</div>
            <div class="notes-block">${escapeHtml(s.notes)}</div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function serverIcon(type) {
  const map = {
    'VPS': '☁',
    'Dedicated': '▣',
    'Cloud': '☁',
    'Database': '⛁',
    'Web': '🌐',
    'Mail': '✉',
    'FTP': '⇅',
    'SSH': '⌨'
  };
  return map[type] || '⚙';
}

function detailItem(label, value, copyable = false) {
  if (!value) {
    return `
      <div class="detail-item">
        <div class="detail-label">${escapeHtml(label)}</div>
        <div class="detail-value empty">—</div>
      </div>
    `;
  }
  return `
    <div class="detail-item">
      <div class="detail-label">${escapeHtml(label)}</div>
      <div class="detail-value">
        <span style="flex: 1; min-width: 0;">${escapeHtml(value)}</span>
        ${copyable ? `<button class="copy-btn" data-copy="${escapeHtml(value)}">Kopyala</button>` : ''}
      </div>
    </div>
  `;
}

function passwordDetail(s, show) {
  if (!s.password) {
    return `
      <div class="detail-item">
        <div class="detail-label">Şifre</div>
        <div class="detail-value empty">—</div>
      </div>
    `;
  }
  return `
    <div class="detail-item">
      <div class="detail-label">Şifre</div>
      <div class="detail-value">
        <div class="password-field">
          ${show
            ? `<span class="password-text">${escapeHtml(s.password)}</span>`
            : `<span class="password-mask">••••••••••</span>`}
        </div>
        <button class="copy-btn" data-toggle-password="${s.id}">${show ? 'Gizle' : 'Göster'}</button>
        <button class="copy-btn" data-copy="${escapeHtml(s.password)}">Kopyala</button>
      </div>
    </div>
  `;
}

/* MODAL HELPERS */
let currentModalSave = null;

function openModal(title, bodyHTML, onSave) {
  els.modal.title.textContent = title;
  els.modal.body.innerHTML = bodyHTML;
  els.modal.backdrop.classList.remove('hidden');
  currentModalSave = onSave;

  setTimeout(() => {
    const first = els.modal.body.querySelector('input, textarea, select');
    if (first) first.focus();
  }, 50);
}

function closeModal() {
  els.modal.backdrop.classList.add('hidden');
  els.modal.body.innerHTML = '';
  currentModalSave = null;
}

els.modal.cancel.addEventListener('click', closeModal);
els.modal.close.addEventListener('click', closeModal);
els.modal.backdrop.addEventListener('click', (e) => {
  if (e.target === els.modal.backdrop) closeModal();
});
els.modal.save.addEventListener('click', async () => {
  if (currentModalSave) {
    try {
      await currentModalSave();
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Bir hata oluştu', 'error');
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.modal.backdrop.classList.contains('hidden')) {
    closeModal();
  }
});

function readForm(fields) {
  const data = {};
  for (const f of fields) {
    const el = document.getElementById(`f_${f}`);
    if (!el) continue;
    let val = el.value.trim();
    if (val === '') val = null;
    data[f] = val;
  }
  return data;
}

/* CUSTOMER MODAL */
async function openCustomerModal(id = null) {
  const customer = id ? await api.customers.get(id) : null;

  const html = `
    <div class="form-grid">
      <div class="form-group full">
        <label class="form-label">Müşteri Adı <span class="required">*</span></label>
        <input id="f_name" class="form-input" type="text" value="${escapeHtml(customer?.name || '')}" placeholder="Ahmet Yılmaz" />
      </div>
      <div class="form-group full">
        <label class="form-label">Şirket</label>
        <input id="f_company" class="form-input" type="text" value="${escapeHtml(customer?.company || '')}" placeholder="ABC Yazılım Ltd." />
      </div>
      <div class="form-group">
        <label class="form-label">E-posta</label>
        <input id="f_email" class="form-input" type="email" value="${escapeHtml(customer?.email || '')}" placeholder="ornek@firma.com" />
      </div>
      <div class="form-group">
        <label class="form-label">Telefon</label>
        <input id="f_phone" class="form-input" type="text" value="${escapeHtml(customer?.phone || '')}" placeholder="+90 555 000 00 00" />
      </div>
      <div class="form-group full">
        <label class="form-label">Notlar</label>
        <textarea id="f_notes" class="form-textarea" placeholder="Ek bilgiler...">${escapeHtml(customer?.notes || '')}</textarea>
      </div>
    </div>
  `;

  openModal(id ? 'Müşteriyi Düzenle' : 'Yeni Müşteri', html, async () => {
    const data = readForm(['name', 'company', 'email', 'phone', 'notes']);
    if (!data.name) {
      showToast('Müşteri adı zorunludur', 'error');
      return;
    }
    if (id) {
      await api.customers.update(id, data);
      showToast('Müşteri güncellendi');
    } else {
      const created = await api.customers.create(data);
      state.selectedCustomerId = created.id;
      showToast('Müşteri eklendi');
    }
    closeModal();
    await loadCustomers();
    await loadCustomerView();
  });
}

/* SERVER MODAL */
const SERVER_TYPES = ['VPS', 'Dedicated', 'Cloud', 'Database', 'Web', 'Mail', 'FTP', 'SSH', 'Diğer'];

async function openServerModal(id = null) {
  const server = id ? await api.servers.get(id) : null;

  const typeOptions = SERVER_TYPES.map(t => `
    <option value="${t}" ${server?.type === t ? 'selected' : ''}>${t}</option>
  `).join('');

  const html = `
    <div class="form-grid">
      <div class="form-group full">
        <label class="form-label">Sunucu Adı <span class="required">*</span></label>
        <input id="f_name" class="form-input" type="text" value="${escapeHtml(server?.name || '')}" placeholder="Web Sunucusu 1" />
      </div>
      <div class="form-group">
        <label class="form-label">Tür</label>
        <select id="f_type" class="form-select">
          <option value="">— Seçiniz —</option>
          ${typeOptions}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">İşletim Sistemi</label>
        <input id="f_os" class="form-input" type="text" value="${escapeHtml(server?.os || '')}" placeholder="Ubuntu 22.04" />
      </div>
      <div class="form-group">
        <label class="form-label">IP Adresi</label>
        <input id="f_ip_address" class="form-input" type="text" value="${escapeHtml(server?.ip_address || '')}" placeholder="192.168.1.1" />
      </div>
      <div class="form-group">
        <label class="form-label">Port</label>
        <input id="f_port" class="form-input" type="number" value="${escapeHtml(server?.port || '')}" placeholder="22" />
      </div>
      <div class="form-group">
        <label class="form-label">Kullanıcı Adı</label>
        <input id="f_username" class="form-input" type="text" value="${escapeHtml(server?.username || '')}" placeholder="root" />
      </div>
      <div class="form-group">
        <label class="form-label">Şifre</label>
        <input id="f_password" class="form-input password" type="text" value="${escapeHtml(server?.password || '')}" placeholder="••••••" />
      </div>
      <div class="form-group">
        <label class="form-label">Sağlayıcı</label>
        <input id="f_provider" class="form-input" type="text" value="${escapeHtml(server?.provider || '')}" placeholder="AWS, Hetzner, DigitalOcean..." />
      </div>
      <div class="form-group">
        <label class="form-label">Konum</label>
        <input id="f_location" class="form-input" type="text" value="${escapeHtml(server?.location || '')}" placeholder="Frankfurt, Almanya" />
      </div>
      <div class="form-group full">
        <label class="form-label">SSH Anahtarı</label>
        <textarea id="f_ssh_key" class="form-textarea" placeholder="-----BEGIN OPENSSH PRIVATE KEY-----..." style="font-family: ui-monospace, monospace; font-size: 11px;">${escapeHtml(server?.ssh_key || '')}</textarea>
      </div>
      <div class="form-group full">
        <label class="form-label">Notlar</label>
        <textarea id="f_notes" class="form-textarea" placeholder="Ek bilgiler...">${escapeHtml(server?.notes || '')}</textarea>
      </div>
    </div>
  `;

  openModal(id ? 'Sunucuyu Düzenle' : 'Yeni Sunucu', html, async () => {
    const data = readForm([
      'name', 'type', 'ip_address', 'port', 'username', 'password',
      'ssh_key', 'os', 'location', 'provider', 'notes'
    ]);
    if (!data.name) {
      showToast('Sunucu adı zorunludur', 'error');
      return;
    }
    if (data.port) data.port = Number(data.port);
    data.customer_id = state.selectedCustomerId;

    if (id) {
      await api.servers.update(id, data);
      showToast('Sunucu güncellendi');
    } else {
      await api.servers.create(data);
      showToast('Sunucu eklendi');
    }
    closeModal();
    await loadCustomerView();
    await loadCustomers();
  });
}

/* EVENT LISTENERS */
els.addCustomerBtn.addEventListener('click', () => openCustomerModal());
els.emptyAddCustomer.addEventListener('click', () => openCustomerModal());
els.editCustomerBtn.addEventListener('click', () => openCustomerModal(state.selectedCustomerId));
els.addServerBtn.addEventListener('click', () => openServerModal());

els.deleteCustomerBtn.addEventListener('click', async () => {
  if (!state.selectedCustomerId) return;
  const customer = state.customers.find((c) => c.id === state.selectedCustomerId);
  const ok = await api.dialog.confirm({
    title: 'Müşteriyi Sil',
    message: `"${customer.name}" silinecek`,
    detail: 'Müşteriye bağlı tüm sunucu kayıtları da silinecektir. Bu işlem geri alınamaz.',
    confirmLabel: 'Sil'
  });
  if (ok) {
    await api.customers.delete(state.selectedCustomerId);
    state.selectedCustomerId = null;
    await loadCustomers();
    await loadCustomerView();
    showToast('Müşteri silindi');
  }
});

let searchTimeout;
els.customerSearch.addEventListener('input', (e) => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    state.searchQuery = e.target.value.trim();
    loadCustomers();
  }, 200);
});

loadCustomers();
