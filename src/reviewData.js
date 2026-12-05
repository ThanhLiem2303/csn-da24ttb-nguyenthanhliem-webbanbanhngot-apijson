export const reviewTextLimit = 600
export const ratingLevels = [5, 4, 3, 2, 1]

export function summarizeReviews(reviews) {
  const distribution = [0, 0, 0, 0, 0]
  let total = 0
  for (const { rating } of reviews) {
    distribution[rating - 1] += 1
    total += rating
  }
  return { average: reviews.length ? total / reviews.length : 0, count: reviews.length, distribution }
}

export const formatRating = value => Number(value).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
