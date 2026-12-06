import type { Document, DocumentFilter } from './documents';

// Демо-данные для гостевого режима, когда бэкенд не запущен
const DEMO_DOCUMENTS: Document[] = [
  { id: 1, title: 'Отчёт по распознаванию: склад №3', description: 'Подсчёт паллет и людей на камерах склада', status: 'published', createdAt: '2026-11-28T10:15:00Z', owner: { id: 1, fio: 'Иван Петров' }, fileKey: 'demo' },
  { id: 2, title: 'Датасет: дорожная сцена', description: 'Разметка автомобилей и пешеходов, 1 200 кадров', status: 'draft', createdAt: '2026-11-25T14:40:00Z', owner: { id: 2, fio: 'Мария Смирнова' }, fileKey: null },
  { id: 3, title: 'Сравнение моделей COCO-SSD и YOLO', description: 'Скорость и точность на тестовом наборе', status: 'published', createdAt: '2026-11-20T09:05:00Z', owner: { id: 1, fio: 'Иван Петров' }, fileKey: 'demo' },
  { id: 4, title: 'Инструкция для операторов', description: 'Как загрузить фото и проверить результат', status: 'archived', createdAt: '2026-10-30T16:20:00Z', owner: { id: 3, fio: 'Алексей Кузнецов' }, fileKey: 'demo' },
  { id: 5, title: 'План пилотного запуска', description: 'Этапы внедрения в офисе', status: 'draft', createdAt: '2026-10-12T11:00:00Z', owner: { id: 2, fio: 'Мария Смирнова' }, fileKey: null },
];

export function getDemoDocuments(f: DocumentFilter) {
  const search = (f.search || '').toLowerCase();
  let list = DEMO_DOCUMENTS.filter((d) =>
    (!f.status || d.status === f.status) &&
    (!search || d.title.toLowerCase().includes(search) || d.description.toLowerCase().includes(search)) &&
    (!f.dateFrom || d.createdAt.slice(0, 10) >= f.dateFrom) &&
    (!f.dateTo || d.createdAt.slice(0, 10) <= f.dateTo)
  );
  const dir = f.sortDir === 'asc' ? 1 : -1;
  list = [...list].sort((a, b) =>
    (f.sortBy === 'title' ? a.title.localeCompare(b.title) : a.createdAt.localeCompare(b.createdAt)) * dir
  );
  return { content: list.slice(f.page * f.size, (f.page + 1) * f.size), totalElements: list.length };
}
