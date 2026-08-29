import { useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { Body, Caption, Title } from '@shared/components/Typography';
import { ApiError } from '@shared/lib/api';
import { getPosts, type Post } from './api';

type Status = 'loading' | 'error' | 'success';

function Separator() {
  return <View className="h-px bg-neutral-200 dark:bg-neutral-800" />;
}

export function PostsScreen() {
  const navigation = useNavigation();
  const [posts, setPosts] = useState<Post[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    getPosts()
      .then(data => {
        if (cancelled) return;
        setPosts(data);
        setStatus('success');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Something went wrong',
        );
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View className="flex-1 bg-white dark:bg-black">
      <View className="px-5 pb-3 pt-6">
        <Pressable
          onPress={() => navigation.goBack()}
          className="mb-4 self-start"
        >
          <Body className="font-lato-bold text-blue-600 dark:text-blue-400">
            ← Back
          </Body>
        </Pressable>
        <Title>Posts</Title>
        <Caption className="mt-1">
          GET https://jsonplaceholder.typicode.com/posts
        </Caption>
      </View>

      {status === 'loading' && (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      )}

      {status === 'error' && (
        <View className="flex-1 items-center justify-center px-5">
          <Body className="text-center text-red-600">{errorMessage}</Body>
        </View>
      )}

      {status === 'success' && (
        <FlatList
          data={posts}
          keyExtractor={item => String(item.id)}
          contentContainerClassName="px-5 pb-10"
          ItemSeparatorComponent={Separator}
          renderItem={({ item }) => (
            <View className="py-4">
              <Body className="font-lato-bold capitalize">{item.title}</Body>
              <Body
                className="mt-1 text-neutral-600 dark:text-neutral-400"
                numberOfLines={2}
              >
                {item.body}
              </Body>
            </View>
          )}
        />
      )}
    </View>
  );
}
