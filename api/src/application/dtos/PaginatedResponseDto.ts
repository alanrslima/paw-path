export interface PaginatedResponseDto<T> {
  items: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export function toPaginatedResponseDto<TDomain, TDto>(
  result: { items: TDomain[]; total: number; page: number; pageSize: number; totalPages: number },
  mapper: (item: TDomain) => TDto,
): PaginatedResponseDto<TDto> {
  return {
    items: result.items.map(mapper),
    meta: {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      totalPages: result.totalPages,
    },
  };
}
