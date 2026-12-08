<?php

namespace App\Exceptions;

use RuntimeException;

/** Error controlado por una regla de negocio (se responde con 409 o 422). */
class ReglaNegocioException extends RuntimeException
{
    public function __construct(string $message, protected int $status = 409, protected mixed $data = null)
    {
        parent::__construct($message);
    }

    public function getStatus(): int
    {
        return $this->status;
    }

    public function getData(): mixed
    {
        return $this->data;
    }
}
