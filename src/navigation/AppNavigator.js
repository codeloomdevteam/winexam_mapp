import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Customer Screens
import WelcomeScreen from '../screens/customer/WelcomeScreen';
import CustomerDashboard from '../screens/customer/CustomerDashboard';
import SubCategoriesScreen from '../screens/customer/SubCategoriesScreen';
import QuizzesScreen from '../screens/customer/QuizzesScreen';
import QuizPlayScreen from '../screens/customer/QuizPlayScreen';
import PaymentScreen from '../screens/customer/PaymentScreen';
import VerifyCodeScreen from '../screens/customer/VerifyCodeScreen';
import MyPaymentsScreen from '../screens/customer/MyPaymentsScreen';
import QuestionSearchScreen from '../screens/customer/QuestionSearchScreen';

// Admin Screens
import AdminDashboard from '../screens/admin/AdminDashboard';
import AdminCategoriesScreen from '../screens/admin/AdminCategoriesScreen';
import AdminQuizzesScreen from '../screens/admin/AdminQuizzesScreen';
import AdminPaymentsScreen from '../screens/admin/AdminPaymentsScreen';
import AdminSettingsScreen from '../screens/admin/AdminSettingsScreen';
import AdminSecurityScreen from '../screens/admin/AdminSecurityScreen';

const Stack = createStackNavigator();

const screenOptions = {
  headerShown: false,
  cardStyle: { backgroundColor: 'transparent' },
  cardStyleInterpolator: ({ current, layouts }) => ({
    cardStyle: {
      transform: [
        {
          translateX: current.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [layouts.screen.width, 0],
          }),
        },
      ],
      opacity: current.progress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0, 0.5, 1],
      }),
    },
  }),
};

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Welcome" screenOptions={screenOptions}>
        {/* Customer */}
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="CustomerDashboard" component={CustomerDashboard} />
        <Stack.Screen name="SubCategories" component={SubCategoriesScreen} />
        <Stack.Screen name="Quizzes" component={QuizzesScreen} />
        <Stack.Screen name="QuizPlay" component={QuizPlayScreen} />
        <Stack.Screen name="Payment" component={PaymentScreen} />
        <Stack.Screen name="VerifyCode" component={VerifyCodeScreen} />
        <Stack.Screen name="MyPayments" component={MyPaymentsScreen} />
        <Stack.Screen name="QuestionSearch" component={QuestionSearchScreen} />

        {/* Admin */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
        <Stack.Screen name="AdminCategories" component={AdminCategoriesScreen} />
        <Stack.Screen name="AdminQuizzes" component={AdminQuizzesScreen} />
        <Stack.Screen name="AdminPayments" component={AdminPaymentsScreen} />
        <Stack.Screen name="AdminSettings" component={AdminSettingsScreen} />
        <Stack.Screen name="AdminSecurity" component={AdminSecurityScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
