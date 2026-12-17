# React 19 Features

> Source: jeffallan `react-expert` references/react-19-features.md (MIT). Corrections and additions are marked **[fix]** / **[add]**.

## use() Hook

```tsx
import { use, Suspense } from 'react';

// Read promises in render
function Comments({ commentsPromise }: { commentsPromise: Promise<Comment[]> }) {
  const comments = use(commentsPromise);
  return (
    <ul>
      {comments.map(c => <li key={c.id}>{c.text}</li>)}
    </ul>
  );
}

// Parent creates promise, child reads it
// [fix] Create the promise in a Server Component (as here) or cache it (React.cache / a
// query library). A promise created inside a CLIENT component's render is a new promise on
// every render, so `use()` suspends forever.
async function Post({ postId }: { postId: string }) {
  const commentsPromise = fetchComments(postId); // not awaited: streams into <Suspense>

  return (
    <article>
      <PostContent id={postId} />
      <Suspense fallback={<CommentsSkeleton />}>
        <Comments commentsPromise={commentsPromise} />
      </Suspense>
    </article>
  );
}

// Read context conditionally
function Theme({ children }: { children: React.ReactNode }) {
  if (someCondition) {
    const theme = use(ThemeContext);
    return <div className={theme}>{children}</div>;
  }
  return children;
}
```

## useActionState

```tsx
// [fix] the action lives in its own 'use server' module; an inline 'use server'
// function is not allowed inside a 'use client' file.
// actions.ts
'use server';
export interface FormState {
  error?: string;
  success?: boolean;
}

export async function submitAction(prevState: FormState, formData: FormData): Promise<FormState> {
  const email = formData.get('email') as string;

  try {
    await subscribe(email);
    return { success: true };
  } catch {
    return { error: 'Failed to subscribe' };
  }
}

// newsletter-form.tsx
'use client';
import { useActionState } from 'react';
import { submitAction } from './actions';

export function NewsletterForm() {
  const [state, formAction, isPending] = useActionState(submitAction, {});

  return (
    <form action={formAction}>
      <input name="email" type="email" required disabled={isPending} />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Subscribing...' : 'Subscribe'}
      </button>
      {state.error && <p className="error">{state.error}</p>}
      {state.success && <p className="success">Subscribed!</p>}
    </form>
  );
}
```

## useFormStatus

```tsx
'use client';
import { useFormStatus } from 'react-dom';

function SubmitButton() {
  const { pending, data, method, action } = useFormStatus();

  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Submitting...' : 'Submit'}
    </button>
  );
}

// Must be used inside a <form>
function ContactForm() {
  return (
    <form action={submitAction}>
      <input name="message" />
      <SubmitButton />
    </form>
  );
}
```

## useOptimistic

```tsx
'use client';
import { useOptimistic } from 'react';

function TodoList({ todos }: { todos: Todo[] }) {
  const [optimisticTodos, addOptimisticTodo] = useOptimistic(
    todos,
    (state, newTodo: Todo) => [...state, newTodo]
  );

  async function addTodo(formData: FormData) {
    const text = formData.get('text') as string;

    // Immediately update UI
    addOptimisticTodo({ id: 'temp', text, completed: false });

    // Then persist
    await createTodo(text);
  }

  return (
    <>
      <ul>
        {optimisticTodos.map(todo => (
          <li key={todo.id}>{todo.text}</li>
        ))}
      </ul>
      <form action={addTodo}>
        <input name="text" />
        <button>Add</button>
      </form>
    </>
  );
}
```

## ref as Prop (No forwardRef)

```tsx
// React 19: ref is just a prop
function Input({ ref, ...props }: { ref?: React.Ref<HTMLInputElement> }) {
  return <input ref={ref} {...props} />;
}

// No need for forwardRef anymore
function Form() {
  const inputRef = useRef<HTMLInputElement>(null);
  return <Input ref={inputRef} placeholder="Enter text" />;
}
```

## Quick Reference

| Hook | Purpose |
|------|---------|
| `use()` | Read promise/context in render |
| `useActionState()` | Form action state + pending |
| `useFormStatus()` | Form pending state (child) |
| `useOptimistic()` | Optimistic UI updates |

| Pattern | When |
|---------|------|
| `use(promise)` | Suspense data fetching |
| `use(context)` | Conditional context read |
| `useActionState` | Server Actions with state |
| `ref` as prop | Replaces `forwardRef` in new code |

## Also new in React 19 **[add]**

- `<title>`, `<meta>` and `<link>` rendered anywhere are hoisted into `<head>`.
- `<Context>` can be rendered directly as a provider (`<ThemeContext value="dark">`).
- Ref callbacks may return a cleanup function.
- `preload`, `preinit`, `preconnect`, `prefetchDNS` from `react-dom` for resource hints.
- React 19.2: `<Activity mode="visible|hidden">` and `useEffectEvent`.
- React Compiler 1.0 (stable since Oct 2025) auto-memoizes; check whether the project enables it before hand-writing `useMemo`/`useCallback`.
