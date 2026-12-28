import 'package:flutter/material.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Farmer Registration')),
      // body: ListView(
      //   padding: const EdgeInsets.all(20),
      //   children: [
      body: Form(
  key: _formKey,
  child: ListView(
    padding: const EdgeInsets.all(20),
    children: [
          // TextField(
          //   controller: _nameController,
          //   decoration: const InputDecoration(labelText: 'Full name'),
          // ),
          TextFormField(
  controller: _nameController,
  decoration: const InputDecoration(labelText: 'Full name'),

  validator: (value) {
    if (value == null || value.trim().isEmpty) {
      return 'Please enter your name';
    }

    return null;
  },
),
          const SizedBox(height: 16),
          // TextField(
          //   controller: _emailController,
          //   keyboardType: TextInputType.emailAddress,
          //   decoration: const InputDecoration(labelText: 'Email'),
          // ),
          TextFormField(
  controller: _emailController,
  keyboardType: TextInputType.emailAddress,
  decoration: const InputDecoration(labelText: 'Email'),

  validator: (value) {
    if (value == null || value.trim().isEmpty) {
      return 'Please enter your email';
    }

    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
        .hasMatch(value.trim())) {
      return 'Please enter a valid email';
    }

    return null;
  },
),
          const SizedBox(height: 16),
          // TextField(
          //   controller: _phoneController,
          //   keyboardType: TextInputType.phone,
          //   decoration: const InputDecoration(labelText: 'Phone'),
          // ),
          TextFormField(
  controller: _phoneController,
  keyboardType: TextInputType.phone,
  decoration: const InputDecoration(labelText: 'Phone'),

  validator: (value) {
    if (value == null || value.trim().isEmpty) {
      return null;
    }

    if (!RegExp(r'^\+?[0-9]{7,15}$')
        .hasMatch(value.trim())) {
      return 'Please enter a valid phone number';
    }

    return null;
  },
),
          const SizedBox(height: 16),
          // TextField(
          //   controller: _passwordController,
          //   obscureText: true,
          //   decoration: const InputDecoration(labelText: 'Password'),
          // ),
          TextFormField(
  controller: _passwordController,
  obscureText: true,
  decoration: const InputDecoration(labelText: 'Password'),

  validator: (value) {
    if (value == null || value.trim().isEmpty) {
      return 'Please enter your password';
    }

    if (value.length < 8) {
      return 'Password must be at least 8 characters';
    }

    return null;
  },
),
          const SizedBox(height: 24),
        //   FilledButton(
        //     onPressed: () {
        //       ScaffoldMessenger.of(context).showSnackBar(
        //         const SnackBar(
        //           content: Text('Registration backend is not implemented yet.'),
        //         ),
        //       );
        //     },
        //     child: const Text('Register'),
        //   ),
        // ],
        FilledButton(
  onPressed: () {
    if (_formKey.currentState!.validate()) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Validation successful. API connection pending.'),
        ),
      );
    }
  },
  child: const Text('Register'),
),
    ],
      ),
      ),
    );
  }
}
