This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

## Stack

- **TypeScript** (strict mode)
- **NativeWind v4** — Tailwind CSS cho RN (`className`), config tại [tailwind.config.js](tailwind.config.js), style gốc tại [global.css](global.css)
- **React Navigation** (native-stack) — điều hướng, entry tại [src/app/navigation/RootNavigator.tsx](src/app/navigation/RootNavigator.tsx)
- **react-native-reanimated**, **react-native-gesture-handler**, **react-native-svg**, **lucide-react-native** — animation, gesture, icon
- **Typography** ([src/shared/components/Typography.tsx](src/shared/components/Typography.tsx)) — 3 font (Poppins/Lato/IBM Plex Mono) đã link native, dùng qua `Title`/`Subtitle`/`Body`/`Caption`/`Mono` thay vì `<Text>` thô — xem [src/assets/README.md](src/assets/README.md)
- **ESLint + Prettier**, chạy tự động trên staged files qua **husky + lint-staged** khi commit

## Cấu trúc thư mục

```
src/
  app/          @app/*       - entry point, navigation, layout gốc
  features/     @features/*  - màn hình và repository theo chức năng
  shared/       @shared/*    - giao diện, tiện ích và SQLite dùng chung
  assets/       @assets/*    - ảnh, font
```

## Bộ khung chuyển từ `exp-mgmt`

| Người phụ trách | Chức năng | Mã nguồn |
|---|---|---|
| Bạn 1 | Ví, ghi và quản lý giao dịch | [`accounts`](src/features/accounts), [`transactions`](src/features/transactions) |
| Bạn 2 | Ngân sách, báo cáo, xuất và khôi phục dữ liệu | [`budgets`](src/features/budgets), [`reports`](src/features/reports), [`backup`](src/features/backup) |
| Bạn 3 | Liên hệ, khoản vay, khoản cho vay và mục tiêu tiết kiệm | [`contacts`](src/features/contacts), [`plans`](src/features/plans) |

Màn **Quản lý** có đường dẫn vào các chức năng trên. Giao dịch có tab riêng. Liên hệ có mẫu thêm và đọc dữ liệu SQLite. Báo cáo hiện tổng thu, tổng chi và chênh lệch của tháng hiện tại. Hai màn sao lưu và khôi phục đã có đường dẫn để tiếp tục triển khai luồng JSON.

Khoản vay, khoản cho vay và mục tiêu tiết kiệm dùng chung bảng `plans`, tương ứng với các loại `borrow`, `lend` và `saving`. Tiếp tục phát triển trên connection trong [`src/shared/lib/db/client.ts`](src/shared/lib/db/client.ts) và schema trong [`src/shared/lib/db/schema.ts`](src/shared/lib/db/schema.ts). Sau khi cài phụ thuộc, chạy `npx tsc --noEmit` và `npm run lint` để kiểm tra mã nguồn.

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `src/app/App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
