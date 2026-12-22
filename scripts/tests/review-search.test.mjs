import assert from 'node:assert/strict';
import test from 'node:test';
import { createReviewSearchIndex, findReviews } from '../../reviews/review-search.js';

const reviews = [
  { id: 1, date: '2026-10-01', title: '가족과 즐겨요', body: '배송이 빠르고 조작감이 좋아요.', links: [{ url: 'https://smartstore.naver.com/kjshop2/products/123', label: '제품 구매' }] },
  { id: 2, date: '2026-10-02', title: 'TV 연결형으로 구입', body: '설치가 편해요.', links: [] },
  { id: 3, date: '2026-10-03', title: '사진 후기', body: '', links: [{ url: 'https://example.com/products/123', label: '하이퍼PC 제품 설명' }] }
];
const index = createReviewSearchIndex(reviews, [{ url: 'https://smartstore.naver.com/kjshop2/products/123', name: '노리박스 신형HX 32+ 스탠드형' }]);

test('review search covers titles, body, link labels, and matched catalogue product names', () => {
  assert.deepEqual(findReviews(index, '가족 배송').map(r => r.id), [1]);
  assert.deepEqual(findReviews(index, '신형hx 스탠드형').map(r => r.id), [1]);
  assert.deepEqual(findReviews(index, '하이퍼PC').map(r => r.id), [3]);
  assert.deepEqual(findReviews(index, 'TV연결형').map(r => r.id), [2]);
  assert.deepEqual(findReviews(index, '없음'), []);
  assert.deepEqual(findReviews(index, '').map(r => r.id), [3, 2, 1]);
});
