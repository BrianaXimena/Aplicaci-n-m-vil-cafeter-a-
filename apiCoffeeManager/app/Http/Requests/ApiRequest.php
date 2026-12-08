<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Base de los Form Requests: PATCH valida solo los campos enviados. */
abstract class ApiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function requerido(): string
    {
        return $this->isMethod('PATCH') ? 'sometimes' : 'required';
    }
}
