import { createApiClient } from '@shared/lib/api';

const client = createApiClient('https://jsonplaceholder.typicode.com');

export interface Post {
  id: number;
  userId: number;
  title: string;
  body: string;
}

export function getPosts() {
  return client.get<Post[]>('/posts');
}
