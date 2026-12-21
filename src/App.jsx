import React, { useState, useEffect, useMemo } from 'react';
import { Button, TextField, Dialog, Pagination } from '../ui/index.js';

export default function App() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedUser, setSelectedUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ first: '', last: '', email: '', phone: '', city: '', country: '' });

  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('dashboard_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('dashboard_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const [searchInput, setSearchInput] = useState('');
  const [genderInput, setGenderInput] = useState('all');
  const [countryInput, setCountryInput] = useState('all');
  const [ageSortInput, setAgeSortInput] = useState('none');

  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    gender: 'all',
    country: 'all',
    ageSort: 'none',
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('https://randomuser.me/api/?results=100');
      if (!response.ok) throw new Error(`Ошибка сервера: ${response.status}`);
      const data = await response.json();
      setUsers(data.results || []);
    } catch (err) {
      setError(err.message || 'Не удалось загрузить пользователей');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);
  const countries = useMemo(() => {
    return Array.from(new Set(users.map((u) => u.location.country))).sort();
  }, [users]);

  const toggleFavorite = (uuid, e) => {
    if (e) e.stopPropagation();
    setFavorites((prev) =>
      prev.includes(uuid) ? prev.filter((id) => id !== uuid) : [...prev, uuid]
    );
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setAppliedFilters({
      search: searchInput.trim().toLowerCase(),
      gender: genderInput,
      country: countryInput,
      ageSort: ageSortInput,
    });
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setGenderInput('all');
    setCountryInput('all');
    setAgeSortInput('none');
    setAppliedFilters({ search: '', gender: 'all', country: 'all', ageSort: 'none' });
    setPage(1);
  };

  const filteredUsers = useMemo(() => {
    return users
      .filter((user) => {
        if (activeTab === 'favorites' && !favorites.includes(user.login.uuid)) {
          return false;
        }
        if (appliedFilters.search) {
          const fullName = `${user.name.first} ${user.name.last}`.toLowerCase();
          const email = user.email.toLowerCase();
          if (!fullName.includes(appliedFilters.search) && !email.includes(appliedFilters.search)) {
            return false;
          }
        }
        if (appliedFilters.gender !== 'all' && user.gender !== appliedFilters.gender) {
          return false;
        }
        if (appliedFilters.country !== 'all' && user.location.country !== appliedFilters.country) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (appliedFilters.ageSort === 'asc') return a.dob.age - b.dob.age;
        if (appliedFilters.ageSort === 'desc') return b.dob.age - a.dob.age;
        return 0;
      });
  }, [users, activeTab, favorites, appliedFilters]);

  const pageCount = Math.ceil(filteredUsers.length / pageSize);
  const currentUsers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, page, pageSize]);

  const openUserModal = (user) => {
    setSelectedUser(user);
    setIsEditing(false);
    setEditForm({
      first: user.name.first,
      last: user.name.last,
      email: user.email,
      phone: user.phone,
      city: user.location.city,
      country: user.location.country,
    });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    setUsers((prev) =>
      prev.map((u) => {
        if (u.login.uuid !== selectedUser.login.uuid) return u;
        const updated = {
          ...u,
          name: { ...u.name, first: editForm.first, last: editForm.last },
          email: editForm.email,
          phone: editForm.phone,
          location: { ...u.location, city: editForm.city, country: editForm.country },
        };
        setSelectedUser(updated);
        return updated;
      })
    );
    setIsEditing(false);
  };

  const formatGender = (g) => (g === 'female' ? 'Женщина' : 'Мужчина');
  const formatDate = (iso) => new Date(iso).toLocaleDateString('ru-RU');

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">👥</span>
          <strong>Users</strong>
        </div>

        <nav className="sidebar-nav">
          <Button
            tone={activeTab === 'all' ? 'primary' : 'secondary'}
            className="nav-btn"
            onClick={() => { setActiveTab('all'); setPage(1); }}
          >
            Все пользователи
          </Button>
          <Button
            tone={activeTab === 'favorites' ? 'primary' : 'secondary'}
            className="nav-btn"
            onClick={() => { setActiveTab('favorites'); setPage(1); }}
          >
            ★ Избранные ({favorites.length})
          </Button>
        </nav>

        <div className="sidebar-counter">
          Найдено: <strong>{filteredUsers.length}</strong> пользователей
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h1>{activeTab === 'all' ? 'Пользователи' : 'Избранные пользователи'}</h1>
          <Button tone="secondary" size="small" onClick={fetchUsers} title="Обновить список">
            ↻ Обновить
          </Button>
        </header>

        <form className="filters-panel" onSubmit={handleApplyFilters}>
          <div className="filters-row">
            <TextField
              label="Поиск"
              placeholder="Имя или email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />

            <div className="list-field">
              <label htmlFor="gender-select">Пол</label>
              <select
                id="gender-select"
                value={genderInput}
                onChange={(e) => setGenderInput(e.target.value)}
              >
                <option value="all">Любой</option>
                <option value="male">Мужской</option>
                <option value="female">Женский</option>
              </select>
            </div>

            <div className="list-field">
              <label htmlFor="country-select">Страна</label>
              <select
                id="country-select"
                value={countryInput}
                onChange={(e) => setCountryInput(e.target.value)}
              >
                <option value="all">Любая</option>
                {countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="list-field">
              <label htmlFor="age-select">Возраст</label>
              <select
                id="age-select"
                value={ageSortInput}
                onChange={(e) => setAgeSortInput(e.target.value)}
              >
                <option value="none">Без сортировки</option>
                <option value="asc">Сначала моложе</option>
                <option value="desc">Сначала старше</option>
              </select>
            </div>

            <div className="filter-actions">
              <Button type="button" tone="secondary" onClick={handleResetFilters}>
                Сбросить
              </Button>
              <Button type="submit" tone="primary">
                Применить
              </Button>
            </div>
          </div>
        </form>

        <div className="toolbar">
          <div className="view-switch">
            <Button
              size="small"
              tone={viewMode === 'grid' ? 'primary' : 'secondary'}
              onClick={() => setViewMode('grid')}
            >
              Карточки
            </Button>
            <Button
              size="small"
              tone={viewMode === 'table' ? 'primary' : 'secondary'}
              onClick={() => setViewMode('table')}
            >
              Таблица
            </Button>
          </div>

          <div className="page-size-control">
            <span>Показывать:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            >
              <option value={8}>8</option>
              <option value={12}>12</option>
              <option value={24}>24</option>
            </select>
          </div>
        </div>
        {loading && <div className="state-box">Загрузка пользователей...</div>}
        {error && (
          <div className="state-box error">
            <p>{error}</p>
            <Button tone="primary" onClick={fetchUsers}>Повторить запрос</Button>
          </div>
        )}

        {!loading && !error && currentUsers.length === 0 && (
          <div className="state-box">Пользователи не найдены. Попробуйте изменить фильтры.</div>
        )}

        {!loading && !error && currentUsers.length > 0 && viewMode === 'grid' && (
          <div className="users-grid">
            {currentUsers.map((user) => {
              const isFav = favorites.includes(user.login.uuid);
              return (
                <article
                  key={user.login.uuid}
                  className="user-card"
                  onClick={() => openUserModal(user)}
                >
                  <button
                    type="button"
                    className={`fav-star ${isFav ? 'active' : ''}`}
                    onClick={(e) => toggleFavorite(user.login.uuid, e)}
                    aria-label="В избранное"
                  >
                    {isFav ? '★' : '☆'}
                  </button>

                  <img
                    src={user.picture.large}
                    alt={`${user.name.first} ${user.name.last}`}
                    className="user-avatar"
                  />
                  <h3>{user.name.first} {user.name.last}</h3>

                  <span className={`badge ${user.gender}`}>
                    {formatGender(user.gender)}, {user.dob.age} лет
                  </span>

                  <p className="user-meta">📍 {user.location.country}, {user.location.city}</p>
                  <p className="user-meta">✉️ {user.email}</p>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && currentUsers.length > 0 && viewMode === 'table' && (
          <div className="table-wrapper">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Фото</th>
                  <th>Имя</th>
                  <th>Пол / Возраст</th>
                  <th>Страна / Город</th>
                  <th>Email</th>
                  <th>Избранное</th>
                </tr>
              </thead>
              <tbody>
                {currentUsers.map((user) => {
                  const isFav = favorites.includes(user.login.uuid);
                  return (
                    <tr key={user.login.uuid} onClick={() => openUserModal(user)}>
                      <td>
                        <img src={user.picture.thumbnail} alt="" className="table-avatar" />
                      </td>
                      <td><strong>{user.name.first} {user.name.last}</strong></td>
                      <td>{formatGender(user.gender)}, {user.dob.age}</td>
                      <td>{user.location.country}, {user.location.city}</td>
                      <td>{user.email}</td>
                      <td>
                        <Button
                          size="small"
                          tone={isFav ? 'primary' : 'secondary'}
                          onClick={(e) => toggleFavorite(user.login.uuid, e)}
                        >
                          {isFav ? '★' : '☆'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && pageCount > 1 && (
          <div className="pagination-wrapper">
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
          </div>
        )}
      </main>

      <Dialog
        open={Boolean(selectedUser)}
        title={selectedUser ? `${selectedUser.name.first} ${selectedUser.name.last}` : ''}
        onDismiss={() => setSelectedUser(null)}
      >
        {selectedUser && !isEditing && (
          <div className="modal-body">
            <div className="modal-profile">
              <img
                src={selectedUser.picture.large}
                alt={selectedUser.name.first}
                className="modal-avatar"
              />
              <div className="modal-details">
                <span className={`badge ${selectedUser.gender}`}>
                  {formatGender(selectedUser.gender)}, {selectedUser.dob.age} лет
                </span>
                <p>✉️ {selectedUser.email}</p>
                <p>📞 {selectedUser.phone}</p>
                <p>📱 {selectedUser.cell}</p>
                <p>
                  📍 {selectedUser.location.street.number} {selectedUser.location.street.name},{' '}
                  {selectedUser.location.city}, {selectedUser.location.state},{' '}
                  {selectedUser.location.postcode}, {selectedUser.location.country}
                </p>
                <p>📅 Регистрация: {formatDate(selectedUser.registered.date)}</p>
              </div>
            </div>

            <div className="modal-footer">
              <Button
                tone="secondary"
                onClick={() => toggleFavorite(selectedUser.login.uuid)}
              >
                {favorites.includes(selectedUser.login.uuid)
                  ? '★ Убрать из избранного'
                  : '☆ Добавить в избранное'}
              </Button>
              <Button tone="secondary" onClick={() => setIsEditing(true)}>
                Редактировать
              </Button>
              <Button tone="primary" onClick={() => setSelectedUser(null)}>
                Закрыть
              </Button>
            </div>
          </div>
        )}

        {selectedUser && isEditing && (
          <form className="edit-form" onSubmit={handleSaveEdit}>
            <TextField
              label="Имя"
              value={editForm.first}
              onChange={(e) => setEditForm({ ...editForm, first: e.target.value })}
              required
            />
            <TextField
              label="Фамилия"
              value={editForm.last}
              onChange={(e) => setEditForm({ ...editForm, last: e.target.value })}
              required
            />
            <TextField
              label="Email"
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              required
            />
            <TextField
              label="Телефон"
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
            />
            <TextField
              label="Город"
              value={editForm.city}
              onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
            />
            <TextField
              label="Страна"
              value={editForm.country}
              onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
            />

            <div className="modal-footer">
              <Button type="button" tone="secondary" onClick={() => setIsEditing(false)}>
                Отмена
              </Button>
              <Button type="submit" tone="primary">
                Сохранить
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
